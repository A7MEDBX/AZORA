import { DEFAULT_LANGUAGE, type SupportedLanguage } from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapDestination } from '../mappers/destination.mapper';
import { mapExperience } from '../mappers/experience.mapper';
import { mapPackage } from '../mappers/package.mapper';
import { mapTour } from '../mappers/tour.mapper';
import { AppError } from '../types/api';
import type { DestinationDetailDto, DestinationDto } from '../types/catalog';
import type { DestinationRow, ExperienceRow, PackageRow, TourRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import { applyActiveOffer, getActiveOffersMap } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listDestinations(
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<DestinationDto[]> {
  return cachedCatalogQuery(`destinations:list:${lang}`, async () => {
    const supabase = getSupabaseClient();

    // Run both queries in parallel instead of sequentially
    const [destRes, toursRes] = await Promise.all([
      supabase
        .from('destinations')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase.from('tours').select('destination_id').eq('is_published', true),
    ]);

    if (destRes.error) {
      throw new AppError(
        `Failed to fetch destinations: ${destRes.error.message}`,
        500,
        'DATABASE_ERROR'
      );
    }

    if (toursRes.error) {
      throw new AppError(
        `Failed to count destination tours: ${toursRes.error.message}`,
        500,
        'DATABASE_ERROR'
      );
    }

    const tourCountByDest = new Map<string, number>();
    for (const row of toursRes.data ?? []) {
      const destId = (row as { destination_id: string }).destination_id;
      tourCountByDest.set(destId, (tourCountByDest.get(destId) ?? 0) + 1);
    }

    const rows = (destRes.data ?? []) as DestinationRow[];
    await ensureRowsTranslatedForLang('destinations', rows, lang);

    return rows.map((row) => mapDestination(row, tourCountByDest.get(row.id) ?? 0));
  });
}

export async function getDestinationBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<DestinationDetailDto> {
  return cachedCatalogQuery(`destinations:slug:${slug}:${lang}`, async () => {
    const supabase = getSupabaseClient();

    const [{ data: destRow, error }, offersMap] = await Promise.all([
      supabase
        .from('destinations')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle(),
      getActiveOffersMap(lang),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch destination: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!destRow) {
      throw new AppError(`Destination "${slug}" not found`, 404, 'NOT_FOUND');
    }

    const destination = destRow as DestinationRow;

    // Fetch tours, linked package IDs, and linked experiences in parallel (3x faster!)
    const [toursRes, pkgLinksRes, expRes] = await Promise.all([
      supabase
        .from('tours')
        .select('*, destination:destinations(id, slug, name, category, image_url, translations)')
        .eq('destination_id', destination.id)
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('package_destinations')
        .select('package_id')
        .eq('destination_id', destination.id),
      supabase
        .from('experiences')
        .select('*, destination:destinations(id, slug, name, category, image_url, translations)')
        .eq('destination_id', destination.id)
        .eq('is_published', true)
        .order('sort_order', { ascending: true }),
    ]);

    if (toursRes.error) {
      throw new AppError(
        `Failed to fetch destination tours: ${toursRes.error.message}`,
        500,
        'DATABASE_ERROR'
      );
    }

    const tourRows = (toursRes.data ?? []) as TourRow[];
    const expRows = (expRes.data ?? []) as ExperienceRow[];

    const packageIds = Array.from(
      new Set(
        (pkgLinksRes.data ?? [])
          .map((r) => (r as { package_id: string }).package_id)
          .filter(Boolean)
      )
    );

    let pkgRows: PackageRow[] = [];
    if (packageIds.length > 0) {
      const { data: rawPkgRows } = await supabase
        .from('packages')
        .select(`
          *,
          package_destinations (
            sort_order,
            destination:destinations (id, slug, name, category, image_url, translations, is_published)
          )
        `)
        .in('id', packageIds)
        .eq('is_published', true)
        .order('sort_order', { ascending: true });

      pkgRows = (rawPkgRows ?? []) as PackageRow[];
    }

    await Promise.all([
      ensureRowsTranslatedForLang('destinations', [destination], lang),
      ensureRowsTranslatedForLang('tours', tourRows, lang),
      ensureRowsTranslatedForLang('packages', pkgRows, lang),
      ensureRowsTranslatedForLang('experiences', expRows, lang),
    ]);

    const tours = tourRows.map((row) => applyActiveOffer(mapTour(row), 'tour', offersMap));
    const packages = pkgRows.map((row) => applyActiveOffer(mapPackage(row), 'package', offersMap));
    const experiences = expRows.map((row) =>
      applyActiveOffer(mapExperience(row), 'experience', offersMap)
    );

    return {
      ...mapDestination(destination, tours.length),
      tours,
      packages,
      experiences,
    };
  });
}

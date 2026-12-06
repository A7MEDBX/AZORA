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

export async function listDestinations(): Promise<DestinationDto[]> {
  return cachedCatalogQuery('destinations:list', async () => {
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

    return ((destRes.data ?? []) as DestinationRow[]).map((row) =>
      mapDestination(row, tourCountByDest.get(row.id) ?? 0)
    );
  });
}

export async function getDestinationBySlug(slug: string): Promise<DestinationDetailDto> {
  return cachedCatalogQuery(`destinations:slug:${slug}`, async () => {
    const supabase = getSupabaseClient();

    const [{ data: destRow, error }, offersMap] = await Promise.all([
      supabase
        .from('destinations')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle(),
      getActiveOffersMap(),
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
        .select('*, destination:destinations(id, slug, name, category, image_url)')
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
        .select('*, destination:destinations(id, slug, name, category, image_url)')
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

    const tours = ((toursRes.data ?? []) as TourRow[]).map((row) =>
      applyActiveOffer(mapTour(row), 'tour', offersMap)
    );

    const packageIds = Array.from(
      new Set(
        (pkgLinksRes.data ?? [])
          .map((r) => (r as { package_id: string }).package_id)
          .filter(Boolean)
      )
    );

    let packages: ReturnType<typeof mapPackage>[] = [];
    if (packageIds.length > 0) {
      const { data: pkgRows } = await supabase
        .from('packages')
        .select(`
          *,
          package_destinations (
            sort_order,
            destination:destinations (id, slug, name, category, image_url, is_published)
          )
        `)
        .in('id', packageIds)
        .eq('is_published', true)
        .order('sort_order', { ascending: true });

      packages = ((pkgRows ?? []) as PackageRow[]).map((row) =>
        applyActiveOffer(mapPackage(row), 'package', offersMap)
      );
    }

    const experiences = ((expRes.data ?? []) as ExperienceRow[]).map((row) =>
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

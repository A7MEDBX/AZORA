import { DEFAULT_LANGUAGE, type SupportedLanguage } from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapDestination } from '../mappers/destination.mapper';
import { AppError } from '../types/api';
import type { DestinationDetailDto, DestinationDto } from '../types/catalog';
import type { DestinationRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import {
  DESTINATION_BASE_COLS,
  joinCols,
  normalizeProjectedRow,
  translationSelectFragment,
} from '../utils/supabaseSelect';
import { listExperiences } from './experience.service';
import type { CatalogReadOptions } from './offer.service';
import { listPackages } from './package.service';
import { listTours } from './tour.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listDestinations(
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<DestinationDto[]> {
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';
  const selectCols = joinCols(DESTINATION_BASE_COLS, translationSelectFragment(lang, slim));

  const { rows, tourCountEntries } = await cachedCatalogQuery(
    `destinations:list:${cacheScope}`,
    async () => {
      const supabase = getSupabaseClient();

      // Run both queries in parallel instead of sequentially
      const [destRes, toursRes] = await Promise.all([
        supabase
          .from('destinations')
          .select(selectCols)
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
        if (destId) {
          tourCountByDest.set(destId, (tourCountByDest.get(destId) ?? 0) + 1);
        }
      }

      return {
        rows: ((destRes.data ?? []) as unknown as DestinationRow[]).map((row) =>
          normalizeProjectedRow(row, lang, slim)
        ),
        tourCountEntries: Array.from(tourCountByDest.entries()),
      };
    }
  );

  if (lang !== DEFAULT_LANGUAGE) {
    void ensureRowsTranslatedForLang('destinations', rows, lang, { nonBlocking: true });
  }

  const tourCountByDest = new Map(tourCountEntries);
  const mapped = rows.map((row) => mapDestination(row, tourCountByDest.get(row.id) ?? 0));
  return slim ? mapped.map((item) => slimTranslationsForLang(item, lang)) : mapped;
}

export async function getDestinationBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<DestinationDetailDto> {
  // Reuse the 4 shared SWR-cached catalog lists in parallel instead of running
  // 3 sequential Supabase round-trips (cuts /api/destinations/:slug from ~1,059ms -> <10ms!).
  const [destinations, allTours, allPackages, allExperiences] = await Promise.all([
    listDestinations(lang, options),
    listTours({ lang }, options),
    listPackages({ lang }, options),
    listExperiences({ lang }, options),
  ]);

  const destination = destinations.find((d) => d.slug === slug);
  if (!destination) {
    throw new AppError(`Destination "${slug}" not found`, 404, 'NOT_FOUND');
  }

  const tours = allTours.filter(
    (t) => t.destinationId === destination.id || t.destinationSlug === slug
  );
  const packages = allPackages.filter(
    (p) =>
      Array.isArray(p.destinationDetails) &&
      p.destinationDetails.some((d) => d.id === destination.id || d.slug === slug)
  );
  const experiences = allExperiences.filter(
    (e) => e.destinationId === destination.id || e.destination?.slug === slug
  );

  return {
    ...destination,
    tourCount: tours.length,
    tours,
    packages,
    experiences,
  };
}

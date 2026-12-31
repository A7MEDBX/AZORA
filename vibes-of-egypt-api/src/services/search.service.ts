import { resolveRequestedLanguage } from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapCruise } from '../mappers/cruise.mapper';
import { mapDestination } from '../mappers/destination.mapper';
import { mapExperience } from '../mappers/experience.mapper';
import { mapJournalArticle } from '../mappers/journal.mapper';
import { mapPackage } from '../mappers/package.mapper';
import { mapTour } from '../mappers/tour.mapper';
import { AppError } from '../types/api';
import type {
  CruiseDto,
  DestinationDto,
  ExperienceDto,
  JournalArticleDto,
  PackageDto,
  TourDto,
} from '../types/catalog';
import type {
  CruiseRow,
  DestinationRow,
  ExperienceRow,
  JournalArticleRow,
  PackageRow,
  TourRow,
} from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import { sanitizePostgrestSearch } from '../utils/sanitize';
import {
  CRUISE_SEARCH_COLS,
  DESTINATION_SEARCH_COLS,
  EXPERIENCE_SEARCH_COLS,
  JOURNAL_SEARCH_COLS,
  PACKAGE_SEARCH_COLS,
  TOUR_SEARCH_COLS,
  joinCols,
  normalizeProjectedRow,
  translationSelectFragment,
} from '../utils/supabaseSelect';
import type { SearchQuery, SearchType } from '../validators/search.validator';
import type { CatalogReadOptions } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export interface SearchResultsResponse {
  query: string;
  type: SearchType;
  total: number;
  results: {
    destinations: DestinationDto[];
    tours: TourDto[];
    packages: PackageDto[];
    cruises: CruiseDto[];
    experiences: ExperienceDto[];
    journal: JournalArticleDto[];
  };
}

const SEARCH_FRESH_TTL_MS = 60_000;
const SEARCH_STALE_TTL_MS = 300_000;

export async function searchCatalog(
  params: SearchQuery,
  options?: CatalogReadOptions
): Promise<SearchResultsResponse> {
  const pattern = sanitizePostgrestSearch(params.q);
  const targetType = params.type;
  const lang = resolveRequestedLanguage(params.lang);
  const slim = Boolean(options?.slimTranslations);
  const perCategoryLimit = Math.min(50, Math.max(1, params.limit ?? 20));

  if (!pattern) {
    return {
      query: params.q,
      type: targetType,
      total: 0,
      results: {
        destinations: [],
        tours: [],
        packages: [],
        cruises: [],
        experiences: [],
        journal: [],
      },
    };
  }

  const cacheScope = slim ? lang : 'all';
  const cacheKey = `search:${cacheScope}:${targetType}:${perCategoryLimit}:${pattern.toLowerCase()}`;

  const rawResults = await cachedCatalogQuery(
    cacheKey,
    async () => {
      const supabase = getSupabaseClient();
      const trFrag = translationSelectFragment(lang, slim);

      const destSelect = joinCols(DESTINATION_SEARCH_COLS, trFrag);
      const tourSelect = joinCols(TOUR_SEARCH_COLS, trFrag);
      const pkgSelect = joinCols(PACKAGE_SEARCH_COLS, trFrag);
      const cruiseSelect = joinCols(CRUISE_SEARCH_COLS, trFrag);
      const expSelect = joinCols(EXPERIENCE_SEARCH_COLS, trFrag);
      const journalSelect = joinCols(JOURNAL_SEARCH_COLS, trFrag);

      const shouldSearch = (t: Exclude<SearchType, 'all'>): boolean =>
        targetType === 'all' || targetType === t;

      const [destinations, tours, packages, cruises, experiences, journal] = await Promise.all([
        shouldSearch('destination')
          ? (async (): Promise<DestinationRow[]> => {
              const { data, error } = await supabase
                .from('destinations')
                .select(destSelect)
                .eq('is_published', true)
                .or(
                  `name.ilike.${pattern},tagline.ilike.${pattern},short_description.ilike.${pattern},description.ilike.${pattern},category.ilike.${pattern}`
                )
                .order('sort_order', { ascending: true })
                .order('created_at', { ascending: false })
                .limit(perCategoryLimit);

              if (error) {
                throw new AppError(
                  `Search destinations failed: ${error.message}`,
                  500,
                  'DATABASE_ERROR'
                );
              }
              return ((data ?? []) as unknown as DestinationRow[]).map((row) =>
                normalizeProjectedRow(row, lang, slim)
              );
            })()
          : Promise.resolve<DestinationRow[]>([]),

        shouldSearch('tour')
          ? (async (): Promise<TourRow[]> => {
              const { data, error } = await supabase
                .from('tours')
                .select(tourSelect)
                .eq('is_published', true)
                .or(
                  `title.ilike.${pattern},subheadline.ilike.${pattern},overview.ilike.${pattern},description.ilike.${pattern},category.ilike.${pattern}`
                )
                .order('sort_order', { ascending: true })
                .order('created_at', { ascending: false })
                .limit(perCategoryLimit);

              if (error) {
                throw new AppError(`Search tours failed: ${error.message}`, 500, 'DATABASE_ERROR');
              }
              return ((data ?? []) as unknown as TourRow[]).map((row) =>
                normalizeProjectedRow(row, lang, slim)
              );
            })()
          : Promise.resolve<TourRow[]>([]),

        shouldSearch('package')
          ? (async (): Promise<PackageRow[]> => {
              const { data, error } = await supabase
                .from('packages')
                .select(pkgSelect)
                .eq('is_published', true)
                .or(
                  `title.ilike.${pattern},overview.ilike.${pattern},description.ilike.${pattern},route.ilike.${pattern},category.ilike.${pattern}`
                )
                .order('sort_order', { ascending: true })
                .order('created_at', { ascending: false })
                .limit(perCategoryLimit);

              if (error) {
                throw new AppError(
                  `Search packages failed: ${error.message}`,
                  500,
                  'DATABASE_ERROR'
                );
              }
              return ((data ?? []) as unknown as PackageRow[]).map((row) =>
                normalizeProjectedRow(row, lang, slim)
              );
            })()
          : Promise.resolve<PackageRow[]>([]),

        shouldSearch('cruise')
          ? (async (): Promise<CruiseRow[]> => {
              const { data, error } = await supabase
                .from('cruises')
                .select(cruiseSelect)
                .eq('is_published', true)
                .or(
                  `title.ilike.${pattern},lead.ilike.${pattern},description.ilike.${pattern},route.ilike.${pattern},cruise_type.ilike.${pattern}`
                )
                .order('sort_order', { ascending: true })
                .order('created_at', { ascending: false })
                .limit(perCategoryLimit);

              if (error) {
                throw new AppError(
                  `Search cruises failed: ${error.message}`,
                  500,
                  'DATABASE_ERROR'
                );
              }
              return ((data ?? []) as unknown as CruiseRow[]).map((row) =>
                normalizeProjectedRow(row, lang, slim)
              );
            })()
          : Promise.resolve<CruiseRow[]>([]),

        shouldSearch('experience')
          ? (async (): Promise<ExperienceRow[]> => {
              const { data, error } = await supabase
                .from('experiences')
                .select(expSelect)
                .eq('is_published', true)
                .or(
                  `title.ilike.${pattern},location.ilike.${pattern},description.ilike.${pattern},category.ilike.${pattern}`
                )
                .order('sort_order', { ascending: true })
                .order('created_at', { ascending: false })
                .limit(perCategoryLimit);

              if (error) {
                throw new AppError(
                  `Search experiences failed: ${error.message}`,
                  500,
                  'DATABASE_ERROR'
                );
              }
              return ((data ?? []) as unknown as ExperienceRow[]).map((row) =>
                normalizeProjectedRow(row, lang, slim)
              );
            })()
          : Promise.resolve<ExperienceRow[]>([]),

        shouldSearch('journal')
          ? (async (): Promise<JournalArticleRow[]> => {
              const { data, error } = await supabase
                .from('journal_articles')
                .select(journalSelect)
                .eq('is_published', true)
                .or(`title.ilike.${pattern},excerpt.ilike.${pattern},category.ilike.${pattern}`)
                .order('published_date', { ascending: false })
                .order('created_at', { ascending: false })
                .limit(perCategoryLimit);

              if (error) {
                throw new AppError(
                  `Search journal failed: ${error.message}`,
                  500,
                  'DATABASE_ERROR'
                );
              }
              return ((data ?? []) as unknown as JournalArticleRow[]).map((row) =>
                normalizeProjectedRow(row, lang, slim)
              );
            })()
          : Promise.resolve<JournalArticleRow[]>([]),
      ]);

      return { destinations, tours, packages, cruises, experiences, journal };
    },
    SEARCH_FRESH_TTL_MS,
    SEARCH_STALE_TTL_MS
  );

  // Trigger non-blocking translation fill for missing non-English rows without stalling GET
  if (lang !== 'en') {
    void Promise.all([
      ensureRowsTranslatedForLang('destinations', rawResults.destinations, lang, {
        nonBlocking: true,
      }),
      ensureRowsTranslatedForLang('tours', rawResults.tours, lang, { nonBlocking: true }),
      ensureRowsTranslatedForLang('packages', rawResults.packages, lang, { nonBlocking: true }),
      ensureRowsTranslatedForLang('cruises', rawResults.cruises, lang, { nonBlocking: true }),
      ensureRowsTranslatedForLang('experiences', rawResults.experiences, lang, {
        nonBlocking: true,
      }),
      ensureRowsTranslatedForLang('journal_articles', rawResults.journal, lang, {
        nonBlocking: true,
      }),
    ]);
  }

  const destinations = rawResults.destinations.map((row) => mapDestination(row, 0));
  const tours = rawResults.tours.map(mapTour);
  const packages = rawResults.packages.map((row) => mapPackage(row));
  const cruises = rawResults.cruises.map(mapCruise);
  const experiences = rawResults.experiences.map(mapExperience);
  const journal = rawResults.journal.map(mapJournalArticle);

  const total =
    destinations.length +
    tours.length +
    packages.length +
    cruises.length +
    experiences.length +
    journal.length;

  return {
    query: params.q,
    type: targetType,
    total,
    results: slim
      ? {
          destinations: destinations.map((d) => slimTranslationsForLang(d, lang)),
          tours: tours.map((t) => slimTranslationsForLang(t, lang)),
          packages: packages.map((p) => slimTranslationsForLang(p, lang)),
          cruises: cruises.map((c) => slimTranslationsForLang(c, lang)),
          experiences: experiences.map((e) => slimTranslationsForLang(e, lang)),
          journal: journal.map((j) => slimTranslationsForLang(j, lang)),
        }
      : {
          destinations,
          tours,
          packages,
          cruises,
          experiences,
          journal,
        },
  };
}

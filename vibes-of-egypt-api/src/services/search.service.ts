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
import type { SearchQuery, SearchType } from '../validators/search.validator';
import { sanitizePostgrestSearch } from '../utils/sanitize';
import { slimTranslationsForLang } from '../utils/localizePayload';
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

export async function searchCatalog(
  params: SearchQuery,
  options?: CatalogReadOptions
): Promise<SearchResultsResponse> {
  const supabase = getSupabaseClient();
  const pattern = sanitizePostgrestSearch(params.q);
  const targetType = params.type;
  const lang = resolveRequestedLanguage(params.lang);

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

  const shouldSearch = (t: Exclude<SearchType, 'all'>): boolean =>
    targetType === 'all' || targetType === t;

  const [destinations, tours, packages, cruises, experiences, journal] = await Promise.all([
    shouldSearch('destination')
      ? (async (): Promise<DestinationDto[]> => {
          const { data, error } = await supabase
            .from('destinations')
            .select('*')
            .eq('is_published', true)
            .or(
              `name.ilike.${pattern},tagline.ilike.${pattern},short_description.ilike.${pattern},description.ilike.${pattern},category.ilike.${pattern}`
            )
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false });

          if (error) {
            throw new AppError(`Search destinations failed: ${error.message}`, 500, 'DATABASE_ERROR');
          }
          const rows = (data ?? []) as DestinationRow[];
          await ensureRowsTranslatedForLang('destinations', rows, lang);
          return rows.map((row) => mapDestination(row, 0));
        })()
      : Promise.resolve<DestinationDto[]>([]),

    shouldSearch('tour')
      ? (async (): Promise<TourDto[]> => {
          const { data, error } = await supabase
            .from('tours')
            .select('*, destination:destinations(id, slug, name, category, image_url, translations)')
            .eq('is_published', true)
            .or(
              `title.ilike.${pattern},subheadline.ilike.${pattern},overview.ilike.${pattern},description.ilike.${pattern},category.ilike.${pattern}`
            )
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false });

          if (error) {
            throw new AppError(`Search tours failed: ${error.message}`, 500, 'DATABASE_ERROR');
          }
          const rows = (data ?? []) as TourRow[];
          await ensureRowsTranslatedForLang('tours', rows, lang);
          return rows.map(mapTour);
        })()
      : Promise.resolve<TourDto[]>([]),

    shouldSearch('package')
      ? (async (): Promise<PackageDto[]> => {
          const { data, error } = await supabase
            .from('packages')
            .select(
              `
              *,
              package_destinations (
                sort_order,
                destination:destinations (id, slug, name, category, image_url, translations, is_published)
              )
            `
            )
            .eq('is_published', true)
            .or(
              `title.ilike.${pattern},overview.ilike.${pattern},description.ilike.${pattern},route.ilike.${pattern},category.ilike.${pattern}`
            )
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false });

          if (error) {
            throw new AppError(`Search packages failed: ${error.message}`, 500, 'DATABASE_ERROR');
          }
          const rows = (data ?? []) as PackageRow[];
          await ensureRowsTranslatedForLang('packages', rows, lang);
          return rows.map((row) => mapPackage(row));
        })()
      : Promise.resolve<PackageDto[]>([]),

    shouldSearch('cruise')
      ? (async (): Promise<CruiseDto[]> => {
          const { data, error } = await supabase
            .from('cruises')
            .select('*')
            .eq('is_published', true)
            .or(
              `title.ilike.${pattern},lead.ilike.${pattern},description.ilike.${pattern},route.ilike.${pattern},cruise_type.ilike.${pattern}`
            )
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false });

          if (error) {
            throw new AppError(`Search cruises failed: ${error.message}`, 500, 'DATABASE_ERROR');
          }
          const rows = (data ?? []) as CruiseRow[];
          await ensureRowsTranslatedForLang('cruises', rows, lang);
          return rows.map(mapCruise);
        })()
      : Promise.resolve<CruiseDto[]>([]),

    shouldSearch('experience')
      ? (async (): Promise<ExperienceDto[]> => {
          const { data, error } = await supabase
            .from('experiences')
            .select('*, destination:destinations(id, slug, name, category, image_url, translations)')
            .eq('is_published', true)
            .or(
              `title.ilike.${pattern},location.ilike.${pattern},description.ilike.${pattern},category.ilike.${pattern}`
            )
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: false });

          if (error) {
            throw new AppError(`Search experiences failed: ${error.message}`, 500, 'DATABASE_ERROR');
          }
          const rows = (data ?? []) as ExperienceRow[];
          await ensureRowsTranslatedForLang('experiences', rows, lang);
          return rows.map(mapExperience);
        })()
      : Promise.resolve<ExperienceDto[]>([]),

    shouldSearch('journal')
      ? (async (): Promise<JournalArticleDto[]> => {
          const { data, error } = await supabase
            .from('journal_articles')
            .select('*')
            .eq('is_published', true)
            .or(
              `title.ilike.${pattern},excerpt.ilike.${pattern},category.ilike.${pattern}`
            )
            .order('published_date', { ascending: false })
            .order('created_at', { ascending: false });

          if (error) {
            throw new AppError(`Search journal failed: ${error.message}`, 500, 'DATABASE_ERROR');
          }
          const rows = (data ?? []) as JournalArticleRow[];
          await ensureRowsTranslatedForLang('journal_articles', rows, lang);
          return rows.map(mapJournalArticle);
        })()
      : Promise.resolve<JournalArticleDto[]>([]),
  ]);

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
    results: options?.slimTranslations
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

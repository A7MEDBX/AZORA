import {
  DEFAULT_LANGUAGE,
  resolveRequestedLanguage,
  type SupportedLanguage,
} from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapExperience } from '../mappers/experience.mapper';
import { AppError } from '../types/api';
import type { ExperienceDto } from '../types/catalog';
import type { ExperienceRow } from '../types/database';
import { cachedCatalogQuery, peekCachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import {
  DESTINATION_SUMMARY_BASE_COLS,
  EXPERIENCE_BASE_COLS,
  joinCols,
  normalizeProjectedRow,
  translationSelectFragment,
} from '../utils/supabaseSelect';
import type { ExperiencesQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap, type CatalogReadOptions } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

function buildExperienceSelect(lang: SupportedLanguage, slim: boolean): string {
  const trFrag = translationSelectFragment(lang, slim);
  const destCols = joinCols(DESTINATION_SUMMARY_BASE_COLS, trFrag);
  return joinCols(EXPERIENCE_BASE_COLS, trFrag, `destination:destinations(${destCols})`);
}

export async function listExperiences(
  filters: ExperiencesQuery,
  options?: CatalogReadOptions
): Promise<ExperienceDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';
  const cacheKey = `experiences:list:${cacheScope}:${filters.category ?? ''}:${filters.destination ?? ''}:${String(filters.featured ?? '')}`;
  const selectCols = buildExperienceSelect(lang, slim);

  const [rows, offersMap] = await Promise.all([
    cachedCatalogQuery(cacheKey, async () => {
      const supabase = getSupabaseClient();

      let destinationIdFilter: string | undefined;

      if (filters.destination && filters.destination.toLowerCase() !== 'all') {
        const normalizedSlug = filters.destination.toLowerCase();
        const cachedDests =
          peekCachedCatalogQuery<{ rows: Array<{ id: string; slug: string }> }>('destinations:list:en') ??
          peekCachedCatalogQuery<{ rows: Array<{ id: string; slug: string }> }>('destinations:list:all');
        const warmDest = cachedDests?.rows?.find((d) => d.slug.toLowerCase() === normalizedSlug);

        if (warmDest) {
          destinationIdFilter = warmDest.id;
        } else {
          const { data: dest, error: destError } = await supabase
            .from('destinations')
            .select('id')
            .eq('slug', normalizedSlug)
            .eq('is_published', true)
            .maybeSingle();

          if (destError) {
            throw new AppError(
              `Failed to resolve destination filter: ${destError.message}`,
              500,
              'DATABASE_ERROR'
            );
          }

          if (!dest) {
            return [];
          }

          destinationIdFilter = (dest as { id: string }).id;
        }
      }

      let query = supabase
        .from('experiences')
        .select(selectCols)
        .eq('is_published', true);

      if (filters.category && filters.category.toLowerCase() !== 'all') {
        query = query.ilike('category', `%${filters.category}%`);
      }

      if (destinationIdFilter) {
        query = query.eq('destination_id', destinationIdFilter);
      }

      if (filters.featured !== undefined) {
        query = query.eq('is_featured', filters.featured);
      }

      const { data, error } = await query
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) {
        throw new AppError(`Failed to fetch experiences: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      return ((data ?? []) as unknown as ExperienceRow[]).map((row) =>
        normalizeProjectedRow(row, lang, slim)
      );
    }),
    getActiveOffersMap(lang, options),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    void ensureRowsTranslatedForLang('experiences', rows, lang, { nonBlocking: true });
  }

  const mapped = rows.map((row) => applyActiveOffer(mapExperience(row), 'experience', offersMap));
  return slim ? mapped.map((item) => slimTranslationsForLang(item, lang)) : mapped;
}

export async function getExperienceBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<ExperienceDto> {
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';

  const warmList =
    peekCachedCatalogQuery<ExperienceRow[]>(`experiences:list:${cacheScope}:::`) ??
    peekCachedCatalogQuery<ExperienceRow[]>('experiences:list:all:::');
  const warmMatch = warmList?.find((item) => item.slug === slug);

  if (warmMatch) {
    const offersMap = await getActiveOffersMap(lang, options);
    if (lang !== DEFAULT_LANGUAGE) {
      await ensureRowsTranslatedForLang('experiences', [warmMatch], lang);
    }
    const mapped = applyActiveOffer(mapExperience(warmMatch), 'experience', offersMap);
    return slim ? slimTranslationsForLang(mapped, lang) : mapped;
  }

  const selectCols = buildExperienceSelect(lang, slim);
  const [row, offersMap] = await Promise.all([
    cachedCatalogQuery(`experiences:slug:${slug}:${cacheScope}`, async () => {
      const supabase = getSupabaseClient();

      const { data, error } = await supabase
        .from('experiences')
        .select(selectCols)
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();

      if (error) {
        throw new AppError(`Failed to fetch experience: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      if (!data) {
        throw new AppError(`Experience "${slug}" not found`, 404, 'NOT_FOUND');
      }

      return normalizeProjectedRow(data as unknown as ExperienceRow, lang, slim);
    }),
    getActiveOffersMap(lang, options),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('experiences', [row], lang);
  }

  const mapped = applyActiveOffer(mapExperience(row), 'experience', offersMap);
  return slim ? slimTranslationsForLang(mapped, lang) : mapped;
}

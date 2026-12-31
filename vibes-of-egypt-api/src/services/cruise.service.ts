import {
  DEFAULT_LANGUAGE,
  resolveRequestedLanguage,
  type SupportedLanguage,
} from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapCruise } from '../mappers/cruise.mapper';
import { AppError } from '../types/api';
import type { CruiseDto } from '../types/catalog';
import type { CruiseRow } from '../types/database';
import { cachedCatalogQuery, peekCachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import {
  CRUISE_BASE_COLS,
  joinCols,
  normalizeProjectedRow,
  translationSelectFragment,
} from '../utils/supabaseSelect';
import type { CruisesQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap, type CatalogReadOptions } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listCruises(
  filters: CruisesQuery,
  options?: CatalogReadOptions
): Promise<CruiseDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';
  const cacheKey = `cruises:list:${cacheScope}:${filters.type ?? ''}:${String(filters.featured ?? '')}`;
  const selectCols = joinCols(CRUISE_BASE_COLS, translationSelectFragment(lang, slim));

  const [rows, offersMap] = await Promise.all([
    cachedCatalogQuery(cacheKey, async () => {
      const supabase = getSupabaseClient();

      let query = supabase
        .from('cruises')
        .select(selectCols)
        .eq('is_published', true);

      if (filters.type && filters.type.toLowerCase() !== 'all') {
        query = query.ilike('cruise_type', `%${filters.type}%`);
      }

      if (filters.featured !== undefined) {
        query = query.eq('is_featured', filters.featured);
      }

      const { data, error } = await query
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) {
        throw new AppError(`Failed to fetch cruises: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      return ((data ?? []) as unknown as CruiseRow[]).map((row) =>
        normalizeProjectedRow(row, lang, slim)
      );
    }),
    getActiveOffersMap(lang, options),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('cruises', rows, lang, { nonBlocking: true });
  }

  const mapped = rows.map((row) => applyActiveOffer(mapCruise(row), 'cruise', offersMap));
  return slim ? mapped.map((item) => slimTranslationsForLang(item, lang)) : mapped;
}

export async function getCruiseBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<CruiseDto> {
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';

  const warmList =
    peekCachedCatalogQuery<CruiseRow[]>(`cruises:list:${cacheScope}::`) ??
    peekCachedCatalogQuery<CruiseRow[]>('cruises:list:all::');
  const warmMatch = warmList?.find((item) => item.slug === slug);

  if (warmMatch) {
    const offersMap = await getActiveOffersMap(lang, options);
    if (lang !== DEFAULT_LANGUAGE) {
      await ensureRowsTranslatedForLang('cruises', [warmMatch], lang, { nonBlocking: true });
    }
    const mapped = applyActiveOffer(mapCruise(warmMatch), 'cruise', offersMap);
    return slim ? slimTranslationsForLang(mapped, lang) : mapped;
  }

  const selectCols = joinCols(CRUISE_BASE_COLS, translationSelectFragment(lang, slim));
  const [row, offersMap] = await Promise.all([
    cachedCatalogQuery(`cruises:slug:${slug}:${cacheScope}`, async () => {
      const supabase = getSupabaseClient();

      const { data, error } = await supabase
        .from('cruises')
        .select(selectCols)
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();

      if (error) {
        throw new AppError(`Failed to fetch cruise: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      if (!data) {
        throw new AppError(`Cruise "${slug}" not found`, 404, 'NOT_FOUND');
      }

      return normalizeProjectedRow(data as unknown as CruiseRow, lang, slim);
    }),
    getActiveOffersMap(lang, options),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('cruises', [row], lang, { nonBlocking: true });
  }

  const mapped = applyActiveOffer(mapCruise(row), 'cruise', offersMap);
  return slim ? slimTranslationsForLang(mapped, lang) : mapped;
}

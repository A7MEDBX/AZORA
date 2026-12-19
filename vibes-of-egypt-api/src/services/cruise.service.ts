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
import { cachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import type { CruisesQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap, type CatalogReadOptions } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listCruises(
  filters: CruisesQuery,
  options?: CatalogReadOptions
): Promise<CruiseDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const cacheKey = `cruises:list:raw:${filters.type ?? ''}:${String(filters.featured ?? '')}`;

  const [rows, offersMap] = await Promise.all([
    cachedCatalogQuery(cacheKey, async () => {
      const supabase = getSupabaseClient();

      let query = supabase
        .from('cruises')
        .select('*')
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

      return (data ?? []) as CruiseRow[];
    }),
    getActiveOffersMap(lang),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('cruises', rows, lang);
  }

  const mapped = rows.map((row) => applyActiveOffer(mapCruise(row), 'cruise', offersMap));
  return options?.slimTranslations
    ? mapped.map((item) => slimTranslationsForLang(item, lang))
    : mapped;
}

export async function getCruiseBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<CruiseDto> {
  const [row, offersMap] = await Promise.all([
    cachedCatalogQuery(`cruises:slug:${slug}:raw`, async () => {
      const supabase = getSupabaseClient();

      const { data, error } = await supabase
        .from('cruises')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();

      if (error) {
        throw new AppError(`Failed to fetch cruise: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      if (!data) {
        throw new AppError(`Cruise "${slug}" not found`, 404, 'NOT_FOUND');
      }

      return data as CruiseRow;
    }),
    getActiveOffersMap(lang),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('cruises', [row], lang);
  }

  const mapped = applyActiveOffer(mapCruise(row), 'cruise', offersMap);
  return options?.slimTranslations ? slimTranslationsForLang(mapped, lang) : mapped;
}

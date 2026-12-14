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
import type { CruisesQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listCruises(filters: CruisesQuery): Promise<CruiseDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const cacheKey = `cruises:list:${lang}:${filters.type ?? ''}:${String(filters.featured ?? '')}`;

  return cachedCatalogQuery(cacheKey, async () => {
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

    const [{ data, error }, offersMap] = await Promise.all([
      query.order('sort_order', { ascending: true }).order('created_at', { ascending: false }),
      getActiveOffersMap(lang),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch cruises: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    const rows = (data ?? []) as CruiseRow[];
    await ensureRowsTranslatedForLang('cruises', rows, lang);

    return rows.map((row) => applyActiveOffer(mapCruise(row), 'cruise', offersMap));
  });
}

export async function getCruiseBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<CruiseDto> {
  return cachedCatalogQuery(`cruises:slug:${slug}:${lang}`, async () => {
    const supabase = getSupabaseClient();

    const [{ data, error }, offersMap] = await Promise.all([
      supabase
        .from('cruises')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle(),
      getActiveOffersMap(lang),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch cruise: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!data) {
      throw new AppError(`Cruise "${slug}" not found`, 404, 'NOT_FOUND');
    }

    const row = data as CruiseRow;
    await ensureRowsTranslatedForLang('cruises', [row], lang);

    return applyActiveOffer(mapCruise(row), 'cruise', offersMap);
  });
}

import {
  DEFAULT_LANGUAGE,
  resolveRequestedLanguage,
  type SupportedLanguage,
} from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapTour } from '../mappers/tour.mapper';
import { AppError } from '../types/api';
import type { TourDto } from '../types/catalog';
import type { TourRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import type { ToursQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap, type CatalogReadOptions } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listTours(
  filters: ToursQuery,
  options?: CatalogReadOptions
): Promise<TourDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const cacheKey = `tours:list:raw:${filters.category ?? ''}:${filters.destination ?? ''}:${String(filters.featured ?? '')}`;

  const [rows, offersMap] = await Promise.all([
    cachedCatalogQuery(cacheKey, async () => {
      const supabase = getSupabaseClient();

      let destinationIdFilter: string | undefined;

      if (filters.destination && filters.destination.toLowerCase() !== 'all') {
        const { data: dest, error: destError } = await supabase
          .from('destinations')
          .select('id')
          .eq('slug', filters.destination.toLowerCase())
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

      let query = supabase
        .from('tours')
        .select('*, destination:destinations(id, slug, name, category, image_url, translations)')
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
        throw new AppError(`Failed to fetch tours: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      return (data ?? []) as TourRow[];
    }),
    getActiveOffersMap(lang),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('tours', rows, lang);
  }

  const mapped = rows.map((row) => applyActiveOffer(mapTour(row), 'tour', offersMap));
  return options?.slimTranslations
    ? mapped.map((item) => slimTranslationsForLang(item, lang))
    : mapped;
}

export async function getTourBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<TourDto> {
  const [row, offersMap] = await Promise.all([
    cachedCatalogQuery(`tours:slug:${slug}:raw`, async () => {
      const supabase = getSupabaseClient();

      const { data, error } = await supabase
        .from('tours')
        .select('*, destination:destinations(id, slug, name, category, image_url, translations)')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();

      if (error) {
        throw new AppError(`Failed to fetch tour: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      if (!data) {
        throw new AppError(`Tour "${slug}" not found`, 404, 'NOT_FOUND');
      }

      return data as TourRow;
    }),
    getActiveOffersMap(lang),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('tours', [row], lang);
  }

  const mapped = applyActiveOffer(mapTour(row), 'tour', offersMap);
  return options?.slimTranslations ? slimTranslationsForLang(mapped, lang) : mapped;
}

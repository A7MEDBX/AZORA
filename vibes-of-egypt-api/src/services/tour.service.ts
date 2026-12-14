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
import type { ToursQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listTours(filters: ToursQuery): Promise<TourDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const cacheKey = `tours:list:${lang}:${filters.category ?? ''}:${filters.destination ?? ''}:${String(filters.featured ?? '')}`;

  return cachedCatalogQuery(cacheKey, async () => {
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

    const [{ data, error }, offersMap] = await Promise.all([
      query.order('sort_order', { ascending: true }).order('created_at', { ascending: false }),
      getActiveOffersMap(lang),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch tours: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    const rows = (data ?? []) as TourRow[];
    await ensureRowsTranslatedForLang('tours', rows, lang);

    return rows.map((row) => applyActiveOffer(mapTour(row), 'tour', offersMap));
  });
}

export async function getTourBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<TourDto> {
  return cachedCatalogQuery(`tours:slug:${slug}:${lang}`, async () => {
    const supabase = getSupabaseClient();

    const [{ data, error }, offersMap] = await Promise.all([
      supabase
        .from('tours')
        .select('*, destination:destinations(id, slug, name, category, image_url, translations)')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle(),
      getActiveOffersMap(lang),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch tour: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!data) {
      throw new AppError(`Tour "${slug}" not found`, 404, 'NOT_FOUND');
    }

    const row = data as TourRow;
    await ensureRowsTranslatedForLang('tours', [row], lang);

    return applyActiveOffer(mapTour(row), 'tour', offersMap);
  });
}

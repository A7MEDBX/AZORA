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
import { cachedCatalogQuery } from '../utils/catalogCache';
import type { ExperiencesQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listExperiences(filters: ExperiencesQuery): Promise<ExperienceDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const cacheKey = `experiences:list:${lang}:${filters.category ?? ''}:${filters.destination ?? ''}:${String(filters.featured ?? '')}`;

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
      .from('experiences')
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
      throw new AppError(`Failed to fetch experiences: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    const rows = (data ?? []) as ExperienceRow[];
    await ensureRowsTranslatedForLang('experiences', rows, lang);

    return rows.map((row) => applyActiveOffer(mapExperience(row), 'experience', offersMap));
  });
}

export async function getExperienceBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<ExperienceDto> {
  return cachedCatalogQuery(`experiences:slug:${slug}:${lang}`, async () => {
    const supabase = getSupabaseClient();

    const [{ data, error }, offersMap] = await Promise.all([
      supabase
        .from('experiences')
        .select('*, destination:destinations(id, slug, name, category, image_url, translations)')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle(),
      getActiveOffersMap(lang),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch experience: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!data) {
      throw new AppError(`Experience "${slug}" not found`, 404, 'NOT_FOUND');
    }

    const row = data as ExperienceRow;
    await ensureRowsTranslatedForLang('experiences', [row], lang);

    return applyActiveOffer(mapExperience(row), 'experience', offersMap);
  });
}

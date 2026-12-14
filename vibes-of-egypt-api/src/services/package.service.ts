import {
  DEFAULT_LANGUAGE,
  resolveRequestedLanguage,
  type SupportedLanguage,
} from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapPackage } from '../mappers/package.mapper';
import { AppError } from '../types/api';
import type { PackageDto } from '../types/catalog';
import type { PackageRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import type { PackagesQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

const PACKAGE_LIST_SELECT = `
  *,
  package_destinations (
    sort_order,
    destination:destinations (
      id,
      slug,
      name,
      category,
      image_url,
      translations,
      is_published
    )
  )
`;

const PACKAGE_DETAIL_SELECT = `
  *,
  package_destinations (
    sort_order,
    destination:destinations (
      id,
      slug,
      name,
      category,
      image_url,
      translations,
      is_published
    )
  ),
  package_itinerary_days (
    id,
    package_id,
    destination_id,
    day_number,
    title,
    description,
    meals,
    accommodation,
    image_url,
    translations,
    created_at,
    destination:destinations (
      id,
      slug,
      name,
      category,
      image_url,
      translations
    )
  )
`;

export async function listPackages(filters: PackagesQuery): Promise<PackageDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const cacheKey = `packages:list:${lang}:${filters.category ?? ''}:${String(filters.featured ?? '')}`;

  return cachedCatalogQuery(cacheKey, async () => {
    const supabase = getSupabaseClient();

    let query = supabase
      .from('packages')
      .select(PACKAGE_LIST_SELECT)
      .eq('is_published', true);

    if (filters.category && filters.category.toLowerCase() !== 'all') {
      query = query.ilike('category', `%${filters.category}%`);
    }

    if (filters.featured !== undefined) {
      query = query.eq('is_featured', filters.featured);
    }

    const [{ data, error }, offersMap] = await Promise.all([
      query.order('sort_order', { ascending: true }).order('created_at', { ascending: false }),
      getActiveOffersMap(lang),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch packages: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    const rows = (data ?? []) as PackageRow[];
    await ensureRowsTranslatedForLang('packages', rows, lang);

    return rows.map((row) => applyActiveOffer(mapPackage(row), 'package', offersMap));
  });
}

export async function getPackageBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<PackageDto> {
  return cachedCatalogQuery(`packages:slug:${slug}:${lang}`, async () => {
    const supabase = getSupabaseClient();

    const [{ data, error }, offersMap] = await Promise.all([
      supabase
        .from('packages')
        .select(PACKAGE_DETAIL_SELECT)
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle(),
      getActiveOffersMap(lang),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch package: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!data) {
      throw new AppError(`Package "${slug}" not found`, 404, 'NOT_FOUND');
    }

    const row = data as PackageRow;
    const days = Array.isArray(row.package_itinerary_days) ? row.package_itinerary_days : [];

    await Promise.all([
      ensureRowsTranslatedForLang('packages', [row], lang),
      ensureRowsTranslatedForLang('package_itinerary_days', days, lang),
    ]);

    return applyActiveOffer(mapPackage(row), 'package', offersMap);
  });
}

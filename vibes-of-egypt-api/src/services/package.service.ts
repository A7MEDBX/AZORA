import { getSupabaseClient } from '../config/supabase';
import { mapPackage } from '../mappers/package.mapper';
import { AppError } from '../types/api';
import type { PackageDto } from '../types/catalog';
import type { PackageRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import type { PackagesQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap } from './offer.service';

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
      image_url
    )
  )
`;

export async function listPackages(filters: PackagesQuery): Promise<PackageDto[]> {
  const cacheKey = `packages:list:${filters.category ?? ''}:${String(filters.featured ?? '')}`;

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
      getActiveOffersMap(),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch packages: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    return ((data ?? []) as PackageRow[]).map((row) =>
      applyActiveOffer(mapPackage(row), 'package', offersMap)
    );
  });
}

export async function getPackageBySlug(slug: string): Promise<PackageDto> {
  return cachedCatalogQuery(`packages:slug:${slug}`, async () => {
    const supabase = getSupabaseClient();

    const [{ data, error }, offersMap] = await Promise.all([
      supabase
        .from('packages')
        .select(PACKAGE_DETAIL_SELECT)
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle(),
      getActiveOffersMap(),
    ]);

    if (error) {
      throw new AppError(`Failed to fetch package: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!data) {
      throw new AppError(`Package "${slug}" not found`, 404, 'NOT_FOUND');
    }

    return applyActiveOffer(mapPackage(data as PackageRow), 'package', offersMap);
  });
}

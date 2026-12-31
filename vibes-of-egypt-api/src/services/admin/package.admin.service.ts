import { getSupabaseClient } from '../../config/supabase';
import { mapPackage } from '../../mappers/package.mapper';
import { AppError } from '../../types/api';
import type { PackageDto } from '../../types/catalog';
import type { PackageRow } from '../../types/database';
import { cachedCatalogQuery } from '../../utils/catalogCache';
import { throwDbError } from '../../utils/dbError';
import { scheduleRecordTranslation } from '../translation.service';
import {
  resolveIsPublished,
  type AdminListQuery,
  type AdminStatus,
} from '../../validators/admin/common.validator';
import type {
  CreatePackageInput,
  PackageDestinationLinkInput,
  PackageItineraryDayInput,
  UpdatePackageInput,
} from '../../validators/admin/package.validator';

export interface AdminPackageDto extends PackageDto {
  status: AdminStatus;
  isPublished: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

const PACKAGE_LIST_SELECT =
  'id, slug, title, category, duration, duration_days, duration_nights, price, rating, reviews_count, badge, image_url, route, is_featured, is_published, sort_order, created_at, updated_at';

const PACKAGE_FULL_SELECT = `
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

function toAdminDto(row: PackageRow): AdminPackageDto {
  return {
    ...mapPackage(row, { includeUnpublishedDestinations: true }),
    status: row.is_published ? 'published' : 'draft',
    isPublished: row.is_published,
    displayOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizePackageDestinationRows(
  links: PackageDestinationLinkInput[]
): Array<{ destination_id: string; sort_order: number }> {
  const deduped = new Map<string, number>();
  for (const link of links) {
    if (!deduped.has(link.destinationId)) {
      deduped.set(link.destinationId, link.displayOrder);
    }
  }
  return Array.from(deduped.entries()).map(([destinationId, sortOrder]) => ({
    destination_id: destinationId,
    sort_order: sortOrder,
  }));
}

function normalizePackageItineraryDayRows(days: PackageItineraryDayInput[]): Array<{
  destination_id: string | null;
  day_number: number;
  title: string;
  description: string;
  meals: string | null;
  accommodation: string | null;
  image_url: string | null;
  translations: Record<string, unknown>;
}> {
  const seenDays = new Set<number>();
  return days.map((day) => {
    if (seenDays.has(day.dayNumber)) {
      throw new AppError(
        `Duplicate itinerary day number (${day.dayNumber}) is not allowed.`,
        400,
        'VALIDATION_ERROR'
      );
    }
    seenDays.add(day.dayNumber);
    return {
      destination_id: day.destinationId ?? null,
      day_number: day.dayNumber,
      title: day.title,
      description: day.description,
      meals: day.meals ?? null,
      accommodation: day.accommodation ?? day.overnightLocation ?? null,
      image_url: day.imageUrl ?? null,
      translations: (day.translations ?? {}) as Record<string, unknown>,
    };
  });
}

/**
 * Fallback helper used ONLY if migration 009 atomic RPCs have not yet been applied (PGRST202).
 * Captures existing child rows before replacing and compensates on insert failure so
 * existing destinations are never silently destroyed.
 */
async function syncPackageDestinationsWithCompensation(
  packageId: string,
  links: PackageDestinationLinkInput[]
): Promise<void> {
  const supabase = getSupabaseClient();
  const normalized = normalizePackageDestinationRows(links);

  // Snapshot existing links so we can restore them if insert fails
  const { data: existingRows, error: snapError } = await supabase
    .from('package_destinations')
    .select('package_id, destination_id, sort_order')
    .eq('package_id', packageId);

  if (snapError) {
    throwDbError(snapError, 'Failed to snapshot existing package destinations');
  }

  const { error: deleteError } = await supabase
    .from('package_destinations')
    .delete()
    .eq('package_id', packageId);

  if (deleteError) {
    throwDbError(deleteError, 'Failed to replace package destinations');
  }

  if (normalized.length === 0) return;

  const rows = normalized.map((r) => ({ package_id: packageId, ...r }));
  const { error: insertError } = await supabase.from('package_destinations').insert(rows);
  if (insertError) {
    if (Array.isArray(existingRows) && existingRows.length > 0) {
      await supabase.from('package_destinations').insert(existingRows);
    }
    throwDbError(insertError, 'Failed to save package destinations');
  }
}

/**
 * Fallback helper used ONLY if migration 009 atomic RPCs have not yet been applied (PGRST202).
 * Snapshots existing itinerary days before replacing and restores them if insert fails.
 */
async function syncPackageItineraryDaysWithCompensation(
  packageId: string,
  days: PackageItineraryDayInput[]
): Promise<void> {
  const supabase = getSupabaseClient();
  const normalized = normalizePackageItineraryDayRows(days);

  const { data: existingDays, error: snapError } = await supabase
    .from('package_itinerary_days')
    .select(
      'package_id, destination_id, day_number, title, description, meals, accommodation, image_url, translations'
    )
    .eq('package_id', packageId);

  if (snapError) {
    throwDbError(snapError, 'Failed to snapshot existing package itinerary days');
  }

  const { error: deleteError } = await supabase
    .from('package_itinerary_days')
    .delete()
    .eq('package_id', packageId);

  if (deleteError) {
    throwDbError(deleteError, 'Failed to replace package itinerary days');
  }

  if (normalized.length === 0) return;

  const rows = normalized.map((r) => ({ package_id: packageId, ...r }));
  const { error: insertError } = await supabase.from('package_itinerary_days').insert(rows);
  if (insertError) {
    if (Array.isArray(existingDays) && existingDays.length > 0) {
      await supabase.from('package_itinerary_days').insert(existingDays);
    }
    throwDbError(insertError, 'Failed to save package itinerary days');
  }
}

export async function listAdminPackages(query: AdminListQuery): Promise<AdminPackageDto[]> {
  return cachedCatalogQuery(
    `admin:packages:list:${query.status ?? 'all'}`,
    async () => {
      const supabase = getSupabaseClient();
      let req = supabase.from('packages').select(PACKAGE_LIST_SELECT);

      if (query.status === 'published') {
        req = req.eq('is_published', true);
      } else if (query.status === 'draft' || query.status === 'archived') {
        req = req.eq('is_published', false);
      }

      const { data, error } = await req
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) throwDbError(error, 'Failed to list packages');
      return ((data ?? []) as unknown as PackageRow[]).map(toAdminDto);
    },
    60_000,
    300_000
  );
}

export async function getAdminPackageById(id: string): Promise<AdminPackageDto> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('packages')
    .select(PACKAGE_FULL_SELECT)
    .eq('id', id)
    .maybeSingle();

  if (error) throwDbError(error, 'Failed to fetch package');
  if (!data) throw new AppError(`Package "${id}" not found`, 404, 'NOT_FOUND');

  return toAdminDto(data as PackageRow);
}

export async function createAdminPackage(input: CreatePackageInput): Promise<AdminPackageDto> {
  const supabase = getSupabaseClient();
  const isPublished = resolveIsPublished(input) ?? false;

  // Validate nested inputs before touching DB
  const normalizedDestinations =
    input.packageDestinations !== undefined
      ? normalizePackageDestinationRows(input.packageDestinations)
      : null;
  const normalizedItineraryDays =
    input.packageItineraryDays !== undefined
      ? normalizePackageItineraryDayRows(input.packageItineraryDays)
      : null;

  const packagePayload = {
    slug: input.slug,
    title: input.title,
    category: input.category ?? null,
    duration: input.duration,
    duration_days: input.durationDays,
    duration_nights: input.durationNights,
    price: input.price,
    rating: input.rating,
    reviews_count: input.reviewsCount,
    badge: input.badge ?? null,
    image_url: input.image,
    gallery: input.images,
    route: input.route,
    hotels: input.hotels ?? null,
    overview: input.overview ?? null,
    description: input.description,
    highlights: input.highlights,
    accommodation: input.accommodation ?? null,
    inclusions: input.inclusions,
    exclusions: input.exclusions,
    translations: input.translations ?? {},
    is_featured: input.featured,
    is_published: isPublished,
    sort_order: input.displayOrder,
  };

  let packageId: string | null = null;

  // Primary atomic path: single PostgreSQL transaction via create_package_atomic RPC
  if (typeof supabase.rpc === 'function') {
    const { data: rpcId, error: rpcError } = await supabase.rpc('create_package_atomic', {
      p_package: packagePayload,
      p_destinations: normalizedDestinations,
      p_itinerary_days: normalizedItineraryDays,
    });

    if (!rpcError && typeof rpcId === 'string') {
      packageId = rpcId;
    } else if (rpcError && rpcError.code !== 'PGRST202') {
      throwDbError(rpcError, 'Failed to create package atomically');
    }
  }

  // Fallback path ONLY when migration 009 RPC is not yet installed (PGRST202)
  if (!packageId) {
    const { data, error } = await supabase
      .from('packages')
      .insert(packagePayload)
      .select('id')
      .single();

    if (error || !data) {
      throwDbError(error ?? { message: 'Insert failed' }, 'Failed to create package');
    }

    packageId = (data as { id: string }).id;

    try {
      if (input.packageDestinations !== undefined) {
        await syncPackageDestinationsWithCompensation(packageId, input.packageDestinations);
      }
      if (input.packageItineraryDays !== undefined) {
        await syncPackageItineraryDaysWithCompensation(packageId, input.packageItineraryDays);
      }
    } catch (childErr) {
      // Remove orphan package row if nested relation creation fails
      await supabase.from('packages').delete().eq('id', packageId);
      throw childErr;
    }
  }

  const created = await getAdminPackageById(packageId);
  scheduleRecordTranslation('packages', created as unknown as Record<string, unknown>);
  return created;
}

export async function updateAdminPackage(
  id: string,
  input: UpdatePackageInput
): Promise<AdminPackageDto> {
  const supabase = getSupabaseClient();
  const updates: Record<string, unknown> = {};

  if (input.slug !== undefined) updates.slug = input.slug;
  if (input.title !== undefined) updates.title = input.title;
  if (input.category !== undefined) updates.category = input.category;
  if (input.duration !== undefined) updates.duration = input.duration;
  if (input.durationDays !== undefined) updates.duration_days = input.durationDays;
  if (input.durationNights !== undefined) updates.duration_nights = input.durationNights;
  if (input.price !== undefined) updates.price = input.price;
  if (input.rating !== undefined) updates.rating = input.rating;
  if (input.reviewsCount !== undefined) updates.reviews_count = input.reviewsCount;
  if (input.badge !== undefined) updates.badge = input.badge;
  if (input.image !== undefined) updates.image_url = input.image;
  if (input.images !== undefined) updates.gallery = input.images;
  if (input.route !== undefined) updates.route = input.route;
  if (input.hotels !== undefined) updates.hotels = input.hotels;
  if (input.overview !== undefined) updates.overview = input.overview;
  if (input.description !== undefined) updates.description = input.description;
  if (input.highlights !== undefined) updates.highlights = input.highlights;
  if (input.accommodation !== undefined) updates.accommodation = input.accommodation;
  if (input.inclusions !== undefined) updates.inclusions = input.inclusions;
  if (input.exclusions !== undefined) updates.exclusions = input.exclusions;
  if (input.translations !== undefined) updates.translations = input.translations;
  if (input.featured !== undefined) updates.is_featured = input.featured;
  if (input.displayOrder !== undefined) updates.sort_order = input.displayOrder;

  const isPublished = resolveIsPublished(input);
  if (isPublished !== undefined) updates.is_published = isPublished;

  // Validate nested inputs before touching DB
  const replaceDestinations = input.packageDestinations !== undefined;
  const normalizedDestinations = replaceDestinations
    ? normalizePackageDestinationRows(input.packageDestinations!)
    : null;
  const replaceItineraryDays = input.packageItineraryDays !== undefined;
  const normalizedItineraryDays = replaceItineraryDays
    ? normalizePackageItineraryDayRows(input.packageItineraryDays!)
    : null;

  let handledByRpc = false;

  // Primary atomic path: single PostgreSQL transaction with SELECT ... FOR UPDATE lock
  if (typeof supabase.rpc === 'function') {
    const { data: rpcId, error: rpcError } = await supabase.rpc('update_package_atomic', {
      p_package_id: id,
      p_updates: updates,
      p_replace_destinations: replaceDestinations,
      p_destinations: normalizedDestinations,
      p_replace_itinerary_days: replaceItineraryDays,
      p_itinerary_days: normalizedItineraryDays,
    });

    if (!rpcError) {
      if (!rpcId) {
        throw new AppError(`Package "${id}" not found`, 404, 'NOT_FOUND');
      }
      handledByRpc = true;
    } else if (rpcError.code !== 'PGRST202') {
      throwDbError(rpcError, 'Failed to update package atomically');
    }
  }

  // Fallback path ONLY when migration 009 RPC is not yet installed (PGRST202)
  if (!handledByRpc) {
    if (Object.keys(updates).length > 0) {
      const { data, error } = await supabase
        .from('packages')
        .update(updates)
        .eq('id', id)
        .select('id')
        .maybeSingle();

      if (error) throwDbError(error, 'Failed to update package');
      if (!data) throw new AppError(`Package "${id}" not found`, 404, 'NOT_FOUND');
    } else {
      await getAdminPackageById(id);
    }

    if (replaceDestinations) {
      await syncPackageDestinationsWithCompensation(id, input.packageDestinations!);
    }
    if (replaceItineraryDays) {
      await syncPackageItineraryDaysWithCompensation(id, input.packageItineraryDays!);
    }
  }

  const updated = await getAdminPackageById(id);
  scheduleRecordTranslation('packages', updated as unknown as Record<string, unknown>);
  return updated;
}

export async function deleteAdminPackage(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('packages')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) throwDbError(error, 'Failed to delete package');
  if (!data) throw new AppError(`Package "${id}" not found`, 404, 'NOT_FOUND');
}

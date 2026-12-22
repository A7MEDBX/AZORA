import { env } from '../config/env';
import { getSupabaseClient } from '../config/supabase';
import { mapReview } from '../mappers/review.mapper';
import { AppError } from '../types/api';
import type { ReviewDto, ReviewsSummaryDto } from '../types/catalog';
import type { ReviewRow } from '../types/database';
import { cachedCatalogQuery, invalidateCatalogCache } from '../utils/catalogCache';
import type { ReviewsQuery } from '../validators/catalog.validator';
import type { CreatePublicReviewInput } from '../validators/review.validator';

export function computeReviewsSummary(reviews: ReviewDto[]): ReviewsSummaryDto {
  const breakdown: ReviewsSummaryDto['ratingBreakdown'] = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };

  let sum = 0;
  for (const review of reviews) {
    const clamped = Math.min(5, Math.max(1, Math.round(review.rating))) as 1 | 2 | 3 | 4 | 5;
    breakdown[clamped] += 1;
    sum += review.rating;
  }

  const totalCount = reviews.length;
  const averageRating = totalCount > 0 ? Math.round((sum / totalCount) * 10) / 10 : 0;

  return {
    averageRating,
    totalCount,
    ratingBreakdown: breakdown,
  };
}

function shouldAutoApproveReviews(): boolean {
  if (typeof process.env.REVIEWS_AUTO_APPROVE === 'string') {
    return process.env.REVIEWS_AUTO_APPROVE.trim().toLowerCase() !== 'false';
  }
  return env.REVIEWS_AUTO_APPROVE_ENABLED;
}

export async function listApprovedReviewsWithMeta(
  filters: ReviewsQuery
): Promise<{ data: ReviewDto[]; meta: ReviewsSummaryDto }> {
  const cacheKey = `reviews:list:${filters.targetType ?? ''}:${filters.targetId ?? ''}:${String(filters.featured ?? '')}:${String(filters.limit ?? '')}:${filters.sort ?? 'recent'}`;

  return cachedCatalogQuery(cacheKey, async () => {
    const supabase = getSupabaseClient();

    let query = supabase.from('reviews').select('*').eq('is_approved', true);

    if (filters.targetType) {
      query = query.eq('entity_type', filters.targetType);
    }

    if (filters.targetId) {
      query = query.eq('entity_slug', filters.targetId);
    }

    if (filters.featured !== undefined) {
      query = query.eq('is_featured', filters.featured);
    }

    if (filters.sort === 'highest') {
      query = query.order('rating', { ascending: false }).order('created_at', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error } = await query;

    if (error) {
      throw new AppError(`Failed to fetch reviews: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    const allMapped = ((data ?? []) as ReviewRow[]).map(mapReview);
    const meta = computeReviewsSummary(allMapped);
    const sliced = filters.limit ? allMapped.slice(0, filters.limit) : allMapped;

    return { data: sliced, meta };
  });
}

export async function listApprovedReviews(filters: ReviewsQuery): Promise<ReviewDto[]> {
  const result = await listApprovedReviewsWithMeta(filters);
  return result.data;
}

export async function createPublicReview(
  input: CreatePublicReviewInput
): Promise<{ review: ReviewDto; approved: boolean }> {
  const todayIso = new Date().toISOString().slice(0, 10);

  // Honeypot triggered: silently accept without writing to the database
  if (input.website && input.website.trim().length > 0) {
    const nowIso = new Date().toISOString();
    const syntheticRow: ReviewRow = {
      id: `accepted-${Date.now()}`,
      author_name: input.name,
      author_email: null,
      author_location: input.country ?? null,
      author_avatar_url: null,
      title: input.title ?? null,
      rating: input.rating,
      review_date: todayIso,
      comment: input.comment,
      entity_type: input.targetType ?? 'general',
      entity_slug: input.targetId ?? null,
      entity_title: input.tripName ?? '',
      is_approved: false,
      is_featured: false,
      created_at: nowIso,
    };
    return { review: mapReview(syntheticRow), approved: false };
  }

  const supabase = getSupabaseClient();
  const autoApprove = shouldAutoApproveReviews();

  const insertPayload = {
    author_name: input.name,
    author_email: input.email,
    author_location: input.country ?? null,
    title: input.title ?? null,
    rating: input.rating,
    review_date: todayIso,
    comment: input.comment,
    entity_type: input.targetType ?? 'general',
    entity_slug: input.targetId ?? null,
    entity_title: input.tripName ?? '',
    is_approved: autoApprove,
    is_featured: false,
  };

  const { data, error } = await supabase
    .from('reviews')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error || !data) {
    throw new AppError(
      `Failed to submit review: ${error?.message ?? 'Unknown database error'}`,
      500,
      'DATABASE_ERROR'
    );
  }

  invalidateCatalogCache();

  const row = data as ReviewRow;
  return {
    review: mapReview(row),
    approved: Boolean(row.is_approved),
  };
}

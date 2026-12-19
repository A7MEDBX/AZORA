import { getSupabaseClient } from '../config/supabase';
import { mapReview } from '../mappers/review.mapper';
import { AppError } from '../types/api';
import type { ReviewDto } from '../types/catalog';
import type { ReviewRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import type { ReviewsQuery } from '../validators/catalog.validator';

export async function listApprovedReviews(filters: ReviewsQuery): Promise<ReviewDto[]> {
  // Share a single warmed cache of approved reviews so per-slug detail page requests
  // (/api/reviews?targetType=tour&targetId=...) respond in < 1ms instead of hitting Supabase cold.
  const allApproved = await cachedCatalogQuery('reviews:approved:all', async () => {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('is_approved', true)
      .order('is_featured', { ascending: false })
      .order('rating', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(`Failed to fetch reviews: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    return ((data ?? []) as ReviewRow[]).map(mapReview);
  });

  let filtered = allApproved;

  if (filters.targetType) {
    filtered = filtered.filter((r) => r.targetType === filters.targetType);
  }

  if (filters.targetId) {
    filtered = filtered.filter((r) => r.targetId === filters.targetId);
  }

  if (filters.featured !== undefined) {
    filtered = filtered.filter((r) => Boolean(r.featured) === filters.featured);
  }

  if (filters.limit && filters.limit > 0) {
    filtered = filtered.slice(0, filters.limit);
  }

  return filtered;
}

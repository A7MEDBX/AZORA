import { getSupabaseClient } from '../config/supabase';
import { mapReview } from '../mappers/review.mapper';
import { AppError } from '../types/api';
import type { ReviewDto } from '../types/catalog';
import type { ReviewRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import type { ReviewsQuery } from '../validators/catalog.validator';

export async function listApprovedReviews(filters: ReviewsQuery): Promise<ReviewDto[]> {
  const cacheKey = `reviews:list:${filters.targetType ?? ''}:${filters.targetId ?? ''}:${String(filters.featured ?? '')}:${String(filters.limit ?? '')}`;

  return cachedCatalogQuery(cacheKey, async () => {
    const supabase = getSupabaseClient();

    let query = supabase
      .from('reviews')
      .select('*')
      .eq('is_approved', true);

    if (filters.targetType) {
      query = query.eq('entity_type', filters.targetType);
    }

    if (filters.targetId) {
      query = query.eq('entity_slug', filters.targetId);
    }

    if (filters.featured !== undefined) {
      query = query.eq('is_featured', filters.featured);
    }

    query = query
      .order('is_featured', { ascending: false })
      .order('rating', { ascending: false })
      .order('created_at', { ascending: false });

    if (filters.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;

    if (error) {
      throw new AppError(`Failed to fetch reviews: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    return ((data ?? []) as ReviewRow[]).map(mapReview);
  });
}

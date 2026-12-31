import { getSupabaseClient } from '../../config/supabase';
import { AppError } from '../../types/api';
import { cachedCatalogQuery } from '../../utils/catalogCache';
import { throwDbError } from '../../utils/dbError';
import type { PaginatedResult } from '../../utils/pagination';
import { sanitizePostgrestSearch } from '../../utils/sanitize';
import type {
  AdminTripPlansQuery,
  UpdateTripPlanStatusInput,
} from '../../validators/admin/tripPlan.admin.validator';

interface TripPlanRow {
  id: string;
  destinations: string[] | null;
  travel_start_date: string | null;
  travel_end_date: string | null;
  is_dates_flexible: boolean;
  duration_days: number;
  adults_count: number;
  children_count: number;
  interests: string[] | null;
  travel_style: string;
  budget_per_person: string;
  full_name: string;
  email: string;
  phone: string;
  country: string;
  additional_notes: string | null;
  preferred_language: string;
  request_mode?: 'custom' | 'specific' | null;
  target_type?: 'tour' | 'package' | 'cruise' | 'experience' | 'destination' | 'offer' | null;
  target_slug?: string | null;
  target_title?: string | null;
  status: string;
  created_at: string;
}

export interface AdminTripPlanDto {
  id: string;
  preferredDestinations: string[];
  travelStartDate: string | null;
  travelEndDate: string | null;
  isDatesFlexible: boolean;
  durationDays: number;
  adultsCount: number;
  childrenCount: number;
  interests: string[];
  travelStyle: string;
  budgetPerPerson: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  additionalNotes: string | null;
  preferredLanguage: string;
  requestMode: 'custom' | 'specific';
  targetType: 'tour' | 'package' | 'cruise' | 'experience' | 'destination' | 'offer' | null;
  targetSlug: string | null;
  targetTitle: string | null;
  status: string;
  createdAt: string;
}

function mapAdminTripPlan(row: TripPlanRow): AdminTripPlanDto {
  return {
    id: row.id,
    preferredDestinations: Array.isArray(row.destinations) ? row.destinations : [],
    travelStartDate: row.travel_start_date,
    travelEndDate: row.travel_end_date,
    isDatesFlexible: row.is_dates_flexible,
    durationDays: row.duration_days,
    adultsCount: row.adults_count,
    childrenCount: row.children_count,
    interests: Array.isArray(row.interests) ? row.interests : [],
    travelStyle: row.travel_style,
    budgetPerPerson: row.budget_per_person,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    country: row.country,
    additionalNotes: row.additional_notes,
    preferredLanguage: row.preferred_language,
    requestMode: row.request_mode === 'specific' ? 'specific' : 'custom',
    targetType: row.target_type ?? null,
    targetSlug: row.target_slug ?? null,
    targetTitle: row.target_title ?? null,
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function listAdminTripPlans(
  query: AdminTripPlansQuery
): Promise<AdminTripPlanDto[]> {
  const cacheKey = `admin:trip-plans:list:${query.status ?? 'all'}:${query.q ?? ''}`;
  return cachedCatalogQuery(
    cacheKey,
    async () => {
      const supabase = getSupabaseClient();
      let req = supabase.from('trip_plans').select('*');

      if (query.status) {
        req = req.eq('status', query.status);
      }

      if (query.q) {
        const pattern = sanitizePostgrestSearch(query.q);
        if (!pattern) return [];
        req = req.or(`full_name.ilike.${pattern},email.ilike.${pattern}`);
      }

      const { data, error } = await req.order('created_at', { ascending: false });
      if (error) throwDbError(error, 'Failed to list trip plans');

      return ((data ?? []) as TripPlanRow[]).map(mapAdminTripPlan);
    },
    30_000,
    120_000
  );
}

/**
 * True SQL-paginated listing using PostgREST `.range(from, to)` + `{ count: 'exact' }`.
 * Eliminates the 1,000-row PostgREST truncation cliff for growing trip-plan tables.
 */
export async function listAdminTripPlansPaginated(
  query: AdminTripPlansQuery
): Promise<PaginatedResult<AdminTripPlanDto>> {
  if (query.page === undefined && query.limit === undefined) {
    const items = await listAdminTripPlans(query);
    return { data: items, total: items.length };
  }

  const limit = Math.min(100, Math.max(1, query.limit ?? 20));
  const page = Math.max(1, query.page ?? 1);
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  const cacheKey = `admin:trip-plans:page:${query.status ?? 'all'}:${query.q ?? ''}:${page}:${limit}`;

  return cachedCatalogQuery(
    cacheKey,
    async () => {
      const supabase = getSupabaseClient();
      let req = supabase.from('trip_plans').select('*', { count: 'exact' });

      if (query.status) {
        req = req.eq('status', query.status);
      }

      if (query.q) {
        const pattern = sanitizePostgrestSearch(query.q);
        if (!pattern) {
          return {
            data: [],
            total: 0,
            pagination: { page, limit, total: 0, totalPages: 0, hasMore: false },
          };
        }
        req = req.or(`full_name.ilike.${pattern},email.ilike.${pattern}`);
      }

      const { data, count, error } = await req
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throwDbError(error, 'Failed to list trip plans');

      const mapped = ((data ?? []) as TripPlanRow[]).map(mapAdminTripPlan);
      const total = typeof count === 'number' ? count : mapped.length;
      const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

      return {
        data: mapped,
        total,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasMore: page < totalPages,
        },
      };
    },
    30_000,
    120_000
  );
}

export async function getAdminTripPlanById(id: string): Promise<AdminTripPlanDto> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('trip_plans')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throwDbError(error, 'Failed to fetch trip plan');
  if (!data) throw new AppError(`Trip plan "${id}" not found`, 404, 'NOT_FOUND');

  return mapAdminTripPlan(data as TripPlanRow);
}

export async function updateAdminTripPlanStatus(
  id: string,
  input: UpdateTripPlanStatusInput
): Promise<AdminTripPlanDto> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('trip_plans')
    .update({ status: input.status })
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) throwDbError(error, 'Failed to update trip plan status');
  if (!data) throw new AppError(`Trip plan "${id}" not found`, 404, 'NOT_FOUND');

  return mapAdminTripPlan(data as TripPlanRow);
}

export async function deleteAdminTripPlan(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('trip_plans')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) throwDbError(error, 'Failed to delete trip plan');
  if (!data) throw new AppError(`Trip plan "${id}" not found`, 404, 'NOT_FOUND');
}

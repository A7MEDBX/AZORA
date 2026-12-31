import { getSupabaseClient } from '../../config/supabase';
import { AppError } from '../../types/api';
import { cachedCatalogQuery } from '../../utils/catalogCache';
import { throwDbError } from '../../utils/dbError';
import type { PaginatedResult } from '../../utils/pagination';
import { sanitizePostgrestSearch } from '../../utils/sanitize';
import type {
  AdminInquiriesQuery,
  InquiryStatus,
  UpdateInquiryStatusInput,
} from '../../validators/admin/inquiry.admin.validator';

interface InquiryRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  country: string | null;
  subject: string | null;
  message: string;
  inquiry_type: string;
  target_slug: string | null;
  target_title: string | null;
  preferred_travel_date: string | null;
  travelers_count: number | null;
  preferred_language: string;
  status: InquiryStatus;
  created_at: string;
}

export interface AdminInquiryDto {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  country: string | null;
  subject: string | null;
  message: string;
  inquiryType: string;
  targetSlug: string | null;
  targetTitle: string | null;
  preferredTravelDate: string | null;
  travelersCount: number | null;
  preferredLanguage: string;
  status: InquiryStatus;
  createdAt: string;
}

function mapAdminInquiry(row: InquiryRow): AdminInquiryDto {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    country: row.country,
    subject: row.subject,
    message: row.message,
    inquiryType: row.inquiry_type,
    targetSlug: row.target_slug,
    targetTitle: row.target_title,
    preferredTravelDate: row.preferred_travel_date,
    travelersCount: row.travelers_count,
    preferredLanguage: row.preferred_language,
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function listAdminInquiries(
  query: AdminInquiriesQuery
): Promise<AdminInquiryDto[]> {
  const cacheKey = `admin:inquiries:list:${query.status ?? 'all'}:${query.q ?? ''}`;
  return cachedCatalogQuery(
    cacheKey,
    async () => {
      const supabase = getSupabaseClient();
      let req = supabase.from('inquiries').select('*');

      if (query.status) {
        req = req.eq('status', query.status);
      }

      if (query.q) {
        const pattern = sanitizePostgrestSearch(query.q);
        if (!pattern) return [];
        req = req.or(`full_name.ilike.${pattern},email.ilike.${pattern},subject.ilike.${pattern}`);
      }

      const { data, error } = await req.order('created_at', { ascending: false });
      if (error) throwDbError(error, 'Failed to list inquiries');

      return ((data ?? []) as InquiryRow[]).map(mapAdminInquiry);
    },
    30_000,
    120_000
  );
}

/**
 * True SQL-paginated listing using PostgREST `.range(from, to)` + `{ count: 'exact' }`.
 * Eliminates the 1,000-row PostgREST truncation cliff for growing lead tables.
 */
export async function listAdminInquiriesPaginated(
  query: AdminInquiriesQuery
): Promise<PaginatedResult<AdminInquiryDto>> {
  if (query.page === undefined && query.limit === undefined) {
    const items = await listAdminInquiries(query);
    return { data: items, total: items.length };
  }

  const limit = Math.min(100, Math.max(1, query.limit ?? 20));
  const page = Math.max(1, query.page ?? 1);
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  const cacheKey = `admin:inquiries:page:${query.status ?? 'all'}:${query.q ?? ''}:${page}:${limit}`;

  return cachedCatalogQuery(
    cacheKey,
    async () => {
      const supabase = getSupabaseClient();
      let req = supabase.from('inquiries').select('*', { count: 'exact' });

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
        req = req.or(`full_name.ilike.${pattern},email.ilike.${pattern},subject.ilike.${pattern}`);
      }

      const { data, count, error } = await req
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throwDbError(error, 'Failed to list inquiries');

      const mapped = ((data ?? []) as InquiryRow[]).map(mapAdminInquiry);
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

export async function getAdminInquiryById(id: string): Promise<AdminInquiryDto> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('inquiries')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throwDbError(error, 'Failed to fetch inquiry');
  if (!data) throw new AppError(`Inquiry "${id}" not found`, 404, 'NOT_FOUND');

  return mapAdminInquiry(data as InquiryRow);
}

export async function updateAdminInquiryStatus(
  id: string,
  input: UpdateInquiryStatusInput
): Promise<AdminInquiryDto> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('inquiries')
    .update({ status: input.status })
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) throwDbError(error, 'Failed to update inquiry status');
  if (!data) throw new AppError(`Inquiry "${id}" not found`, 404, 'NOT_FOUND');

  return mapAdminInquiry(data as InquiryRow);
}

export async function deleteAdminInquiry(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('inquiries')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) throwDbError(error, 'Failed to delete inquiry');
  if (!data) throw new AppError(`Inquiry "${id}" not found`, 404, 'NOT_FOUND');
}

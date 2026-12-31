import { getSupabaseClient } from '../../config/supabase';
import { cachedCatalogQuery } from '../../utils/catalogCache';
import { throwDbError } from '../../utils/dbError';
import { listAdminInquiries, type AdminInquiryDto } from './inquiry.admin.service';
import { listAdminReviews, type AdminReviewDto } from './review.admin.service';
import { listAdminTripPlans, type AdminTripPlanDto } from './tripPlan.admin.service';

export interface CatalogCountKpi {
  total: number;
  published: number;
}

export interface AdminStatsDto {
  catalog: {
    destinations: CatalogCountKpi;
    tours: CatalogCountKpi;
    packages: CatalogCountKpi;
    cruises: CatalogCountKpi;
    experiences: CatalogCountKpi;
    journalArticles: CatalogCountKpi;
  };
  activeSpecialOffers: number;
  pendingReviews: number;
  newInquiries: number;
  newTripPlans: number;
}

export interface AdminNotificationsDto {
  inquiries: AdminInquiryDto[];
  tripPlans: AdminTripPlanDto[];
  reviews: AdminReviewDto[];
}

const ADMIN_STATS_FRESH_MS = 60_000;
const ADMIN_STATS_STALE_MS = 300_000;
const ADMIN_NOTIFICATIONS_FRESH_MS = 30_000;
const ADMIN_NOTIFICATIONS_STALE_MS = 120_000;

async function countRows(
  table: string,
  filter?: { column: string; value: string | boolean }
): Promise<number> {
  const supabase = getSupabaseClient();
  let query = supabase.from(table).select('id', { count: 'exact', head: true });

  if (filter) {
    query = query.eq(filter.column, filter.value);
  }

  const { count, error } = await query;
  if (error) {
    throwDbError(error, `Failed to count rows in ${table}`);
  }
  return count ?? 0;
}

async function countCatalogTable(table: string): Promise<CatalogCountKpi> {
  const [total, published] = await Promise.all([
    countRows(table),
    countRows(table, { column: 'is_published', value: true }),
  ]);
  return { total, published };
}

export async function getAdminStats(): Promise<AdminStatsDto> {
  return cachedCatalogQuery(
    'admin:stats',
    async () => {
      // Primary path: single-round-trip PostgreSQL RPC (reduces 16 HTTP queries -> 1)
      const supabase = getSupabaseClient();
      if (typeof supabase.rpc === 'function') {
        const { data: rpcData, error: rpcError } = await supabase.rpc('get_admin_dashboard_stats');
        if (!rpcError && rpcData && typeof rpcData === 'object' && 'catalog' in rpcData) {
          return rpcData as AdminStatsDto;
        }
        // Gracefully fall back if migration 009 RPC has not been applied yet (PGRST202)
        if (rpcError && rpcError.code !== 'PGRST202') {
          throwDbError(rpcError, 'Failed to fetch admin dashboard stats');
        }
      }

      const [
        destinations,
        tours,
        packages,
        cruises,
        experiences,
        journalArticles,
        activeSpecialOffers,
        pendingReviews,
        newInquiries,
        newTripPlans,
      ] = await Promise.all([
        countCatalogTable('destinations'),
        countCatalogTable('tours'),
        countCatalogTable('packages'),
        countCatalogTable('cruises'),
        countCatalogTable('experiences'),
        countCatalogTable('journal_articles'),
        countRows('special_offers', { column: 'is_active', value: true }),
        countRows('reviews', { column: 'is_approved', value: false }),
        countRows('inquiries', { column: 'status', value: 'new' }),
        countRows('trip_plans', { column: 'status', value: 'new' }),
      ]);

      return {
        catalog: {
          destinations,
          tours,
          packages,
          cruises,
          experiences,
          journalArticles,
        },
        activeSpecialOffers,
        pendingReviews,
        newInquiries,
        newTripPlans,
      };
    },
    ADMIN_STATS_FRESH_MS,
    ADMIN_STATS_STALE_MS
  );
}

export async function getAdminNotifications(): Promise<AdminNotificationsDto> {
  return cachedCatalogQuery(
    'admin:notifications',
    async () => {
      const [inquiries, tripPlans, reviews] = await Promise.all([
        listAdminInquiries({ status: 'new' }),
        listAdminTripPlans({ status: 'new' }),
        listAdminReviews({ approved: false }),
      ]);

      return { inquiries, tripPlans, reviews };
    },
    ADMIN_NOTIFICATIONS_FRESH_MS,
    ADMIN_NOTIFICATIONS_STALE_MS
  );
}

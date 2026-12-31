import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EventEmitter } from 'node:events';
import nodemailer from 'nodemailer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Ensure test env vars are set before importing modules
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-min-32-chars-12345';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://mock.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'mock-service-role-key';

// ============================================================================
// Mockable Supabase & Cloudinary fixtures
// ============================================================================
type QueryCall = {
  table: string;
  op: 'select' | 'insert' | 'update' | 'delete' | 'upsert';
  selectCols?: string;
  payload?: unknown;
  limit?: number;
};

const queryLog: QueryCall[] = [];
const rpcMock = vi.fn();
let tableHandler: (
  table: string,
  op: QueryCall['op'],
  ctx: { selectCols?: string; payload?: unknown; filters: Record<string, unknown>; limit?: number }
) => Promise<{ data: unknown; error: unknown; count?: number | null }> = async () => ({
  data: [],
  error: null,
  count: 0,
});

function createQueryBuilder(table: string) {
  let op: QueryCall['op'] = 'select';
  let selectCols: string | undefined;
  let payload: unknown;
  let limitVal: number | undefined;
  const filters: Record<string, unknown> = {};

  const exec = () => {
    queryLog.push({ table, op, selectCols, payload, limit: limitVal });
    return tableHandler(table, op, { selectCols, payload, filters, limit: limitVal });
  };

  const builder: Record<string, unknown> = {
    select: vi.fn((cols?: string) => {
      if (op === 'select') selectCols = cols;
      return builder;
    }),
    insert: vi.fn((rows: unknown) => {
      op = 'insert';
      payload = rows;
      return builder;
    }),
    update: vi.fn((rows: unknown) => {
      op = 'update';
      payload = rows;
      return builder;
    }),
    upsert: vi.fn((rows: unknown) => {
      op = 'upsert';
      payload = rows;
      return builder;
    }),
    delete: vi.fn(() => {
      op = 'delete';
      return builder;
    }),
    eq: vi.fn((col: string, val: unknown) => {
      filters[col] = val;
      return builder;
    }),
    in: vi.fn(() => builder),
    ilike: vi.fn(() => builder),
    or: vi.fn(() => builder),
    order: vi.fn(() => builder),
    limit: vi.fn((n: number) => {
      limitVal = n;
      return builder;
    }),
    single: vi.fn(async () => {
      const res = await exec();
      const row = Array.isArray(res.data) ? res.data[0] ?? null : res.data;
      return { data: row, error: res.error };
    }),
    maybeSingle: vi.fn(async () => {
      const res = await exec();
      const row = Array.isArray(res.data) ? res.data[0] ?? null : res.data;
      return { data: row, error: res.error };
    }),
    then: (
      resolveFn: (val: { data: unknown; error: unknown; count?: number | null }) => void,
      rejectFn?: (err: unknown) => void
    ) => exec().then(resolveFn, rejectFn),
  };

  return builder;
}

vi.mock('../src/config/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/config/supabase')>();
  return {
    ...actual,
    getSupabaseClient: () => ({
      from: vi.fn((table: string) => createQueryBuilder(table)),
      rpc: rpcMock,
    }),
  };
});

const cloudinaryUploadStreamMock = vi.fn();
const cloudinaryDestroyMock = vi.fn();

vi.mock('../src/config/cloudinary', () => ({
  getCloudinary: () => ({
    uploader: {
      upload_stream: cloudinaryUploadStreamMock,
      destroy: cloudinaryDestroyMock,
    },
  }),
}));

import { createResilientSupabaseFetch } from '../src/config/supabase';
import { getEncodingQuality } from '../src/middleware/compress';
import {
  createAdminPackage,
  updateAdminPackage,
} from '../src/services/admin/package.admin.service';
import { getAdminStats } from '../src/services/admin/stats.admin.service';
import {
  deleteImageFromStorage,
  uploadImageToStorage,
} from '../src/services/admin/upload.admin.service';
import {
  resetSmtpTransporterForTests,
  sendAdminInquiryNotification,
} from '../src/services/email.service';
import { getActiveOffersMap } from '../src/services/offer.service';
import { searchCatalog } from '../src/services/search.service';
import {
  clearTranslationMemoryCache,
  ensureRowsTranslatedForLang,
  setTranslationProviderForTesting,
} from '../src/services/translation.service';
import type { TranslationsMap } from '../src/types/database';
import {
  cachedCatalogQuery,
  getCatalogCacheStats,
  invalidateCatalogCache,
  invalidateCatalogCacheByPrefix,
} from '../src/utils/catalogCache';
import { applyOptionalPagination } from '../src/utils/pagination';
import {
  createPackageSchema,
  updatePackageSchema,
} from '../src/validators/admin/package.validator';

const SAMPLE_PACKAGE_ROW = {
  id: 'pkg-1',
  slug: 'classic-nile',
  title: 'Classic Nile Journey',
  category: 'Classic',
  duration: '7 Days / 6 Nights',
  duration_days: 7,
  duration_nights: 6,
  price: 2400,
  rating: 4.9,
  reviews_count: 14,
  badge: 'Bestseller',
  image_url: 'https://cdn.example.com/nile.jpg',
  gallery: [],
  route: 'Cairo - Luxor - Aswan',
  hotels: '5-Star',
  overview: 'Timeless Nile itinerary',
  description: 'A curated 7-day Nile adventure across Cairo, Luxor, and Aswan.',
  highlights: ['Pyramids of Giza'],
  accommodation: '5-Star Hotels',
  inclusions: ['Private Egyptologist'],
  exclusions: ['International flights'],
  translations: {},
  is_featured: true,
  is_published: true,
  sort_order: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  package_destinations: [],
  package_itinerary_days: [],
};

describe('Phase 2 — API Performance, Transaction Safety & Reliability', () => {
  beforeEach(() => {
    queryLog.length = 0;
    rpcMock.mockReset();
    cloudinaryUploadStreamMock.mockReset();
    cloudinaryDestroyMock.mockReset();
    invalidateCatalogCache();
    clearTranslationMemoryCache();
    setTranslationProviderForTesting(null);
    resetSmtpTransporterForTests();
    tableHandler = async () => ({ data: [], error: null, count: 0 });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setTranslationProviderForTesting(null);
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_SECURE;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
  });

  // ==========================================================================
  // 1. Database Transaction Safety, Rollback & Concurrent Updates
  // ==========================================================================
  describe('Package Transaction Safety, Rollback & Validation', () => {
    it('routes updateAdminPackage through atomic update_package_atomic RPC', async () => {
      rpcMock.mockResolvedValueOnce({ data: 'pkg-1', error: null });
      tableHandler = async (table) => {
        if (table === 'packages') return { data: SAMPLE_PACKAGE_ROW, error: null };
        return { data: [], error: null };
      };

      const updated = await updateAdminPackage('pkg-1', {
        title: 'Classic Nile Journey — Updated',
        packageDestinations: [
          { destinationId: '00000000-0000-4000-8000-000000000001', displayOrder: 0 },
          { destinationId: '00000000-0000-4000-8000-000000000001', displayOrder: 2 }, // Duplicate deduplicated
        ],
        packageItineraryDays: [
          { dayNumber: 1, title: 'Arrival in Cairo', description: 'Meet & greet at Cairo Airport.' },
        ],
      });

      expect(updated.id).toBe('pkg-1');
      expect(rpcMock).toHaveBeenCalledTimes(1);
      expect(rpcMock).toHaveBeenCalledWith(
        'update_package_atomic',
        expect.objectContaining({
          p_package_id: 'pkg-1',
          p_replace_destinations: true,
          p_destinations: [
            { destination_id: '00000000-0000-4000-8000-000000000001', sort_order: 0 },
          ],
          p_replace_itinerary_days: true,
          p_itinerary_days: [
            expect.objectContaining({ day_number: 1, title: 'Arrival in Cairo' }),
          ],
        })
      );
    });

    it('aborts atomically on RPC foreign-key/constraint failure without issuing destructive follow-up deletes', async () => {
      rpcMock.mockResolvedValueOnce({
        data: null,
        error: { code: '23503', message: 'insert or update on table "package_destinations" violates foreign key constraint' },
      });

      await expect(
        updateAdminPackage('pkg-1', {
          packageDestinations: [
            { destinationId: '00000000-0000-4000-8000-000000000099', displayOrder: 0 },
          ],
        })
      ).rejects.toMatchObject({ statusCode: 409 });

      // Must NOT fall through to separate DELETE/INSERT table calls when RPC enforces transaction rollback
      expect(queryLog.filter((q) => q.op === 'delete')).toHaveLength(0);
    });

    it('restores snapshotted package_destinations if insert fails in pre-migration PGRST202 fallback', async () => {
      rpcMock.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST202', message: 'Could not find the function public.update_package_atomic' },
      });

      const originalLinks = [
        { package_id: 'pkg-1', destination_id: 'dest-existing-1', sort_order: 0 },
        { package_id: 'pkg-1', destination_id: 'dest-existing-2', sort_order: 1 },
      ];
      let destStore = [...originalLinks];
      let insertAttempt = 0;

      tableHandler = async (table, op, ctx) => {
        if (table === 'packages') return { data: SAMPLE_PACKAGE_ROW, error: null };
        if (table === 'package_destinations') {
          if (op === 'select') return { data: [...destStore], error: null };
          if (op === 'delete') {
            destStore = [];
            return { data: null, error: null };
          }
          if (op === 'insert') {
            insertAttempt += 1;
            if (insertAttempt === 1) {
              // Simulate FK constraint violation on the new rows
              return { data: null, error: { code: '23503', message: 'FK violation on destination_id' } };
            }
            // Compensation insert restores snapshotted rows
            destStore = ctx.payload as typeof originalLinks;
            return { data: destStore, error: null };
          }
        }
        return { data: [], error: null };
      };

      await expect(
        updateAdminPackage('pkg-1', {
          packageDestinations: [
            { destinationId: '00000000-0000-4000-8000-000000000099', displayOrder: 0 },
          ],
        })
      ).rejects.toMatchObject({ statusCode: 409 });

      // Existing package destinations MUST be preserved after failed insert!
      expect(destStore).toEqual(originalLinks);
    });

    it('restores snapshotted itinerary days if insert fails in pre-migration PGRST202 fallback', async () => {
      rpcMock.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST202', message: 'Function not found' },
      });

      const originalDays = [
        {
          package_id: 'pkg-1',
          destination_id: null,
          day_number: 1,
          title: 'Original Day 1',
          description: 'Original schedule',
          meals: 'Breakfast',
          accommodation: 'Cairo Hotel',
          image_url: null,
          translations: {},
        },
      ];
      let dayStore = [...originalDays];
      let insertAttempt = 0;

      tableHandler = async (table, op, ctx) => {
        if (table === 'packages') return { data: SAMPLE_PACKAGE_ROW, error: null };
        if (table === 'package_itinerary_days') {
          if (op === 'select') return { data: [...dayStore], error: null };
          if (op === 'delete') {
            dayStore = [];
            return { data: null, error: null };
          }
          if (op === 'insert') {
            insertAttempt += 1;
            if (insertAttempt === 1) {
              return { data: null, error: { code: '23505', message: 'Unique constraint failed' } };
            }
            dayStore = ctx.payload as typeof originalDays;
            return { data: dayStore, error: null };
          }
        }
        return { data: [], error: null };
      };

      await expect(
        updateAdminPackage('pkg-1', {
          packageItineraryDays: [
            { dayNumber: 1, title: 'New Day 1', description: 'Replacement description' },
          ],
        })
      ).rejects.toMatchObject({ statusCode: 409 });

      expect(dayStore).toEqual(originalDays);
    });

    it('deletes orphan parent package if child insert fails during createAdminPackage PGRST202 fallback', async () => {
      rpcMock.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST202', message: 'Function not found' },
      });

      let deletedOrphanId: unknown = null;
      tableHandler = async (table, op, ctx) => {
        if (table === 'packages' && op === 'insert') {
          return { data: { id: 'orphan-pkg-99' }, error: null };
        }
        if (table === 'packages' && op === 'delete') {
          deletedOrphanId = ctx.filters.id;
          return { data: null, error: null };
        }
        if (table === 'package_destinations' && op === 'select') {
          return { data: [], error: null };
        }
        if (table === 'package_destinations' && op === 'delete') {
          return { data: null, error: null };
        }
        if (table === 'package_destinations' && op === 'insert') {
          return { data: null, error: { code: '23503', message: 'Missing destination FK' } };
        }
        return { data: [], error: null };
      };

      await expect(
        createAdminPackage({
          slug: 'orphan-test',
          title: 'Orphan Package Test',
          duration: '3 Days',
          durationDays: 3,
          durationNights: 2,
          price: 900,
          rating: 5,
          reviewsCount: 0,
          image: 'https://cdn.example.com/img.jpg',
          images: [],
          route: 'Cairo',
          description: 'Test description for orphan package cleanup.',
          highlights: [],
          inclusions: [],
          exclusions: [],
          featured: false,
          displayOrder: 0,
          packageDestinations: [
            { destinationId: '00000000-0000-4000-8000-000000000099', displayOrder: 0 },
          ],
        })
      ).rejects.toMatchObject({ statusCode: 409 });

      expect(deletedOrphanId).toBe('orphan-pkg-99');
    });

    it('rejects duplicate itinerary day numbers at Zod schema validation before touching DB', () => {
      const parsedUpdate = updatePackageSchema.safeParse({
        packageItineraryDays: [
          { dayNumber: 1, title: 'Day One', description: 'Arrive in Cairo.' },
          { dayNumber: 1, title: 'Duplicate Day One', description: 'Conflict.' },
        ],
      });
      expect(parsedUpdate.success).toBe(false);

      const parsedCreate = createPackageSchema.safeParse({
        slug: 'dup-day-pkg',
        title: 'Duplicate Day Package',
        duration: '2 Days',
        image: 'https://cdn.example.com/a.jpg',
        route: 'Cairo',
        description: 'Testing duplicate day rejection.',
        packageItineraryDays: [
          { dayNumber: 2, title: 'Day 2A', description: 'First day 2.' },
          { dayNumber: 2, title: 'Day 2B', description: 'Second day 2.' },
        ],
      });
      expect(parsedCreate.success).toBe(false);
    });

    it('serializes concurrent updateAdminPackage calls through locked atomic RPC without payload mixing', async () => {
      const capturedUpdates: Array<Record<string, unknown>> = [];
      rpcMock.mockImplementation(async (_fn: string, params: Record<string, unknown>) => {
        capturedUpdates.push(params);
        await new Promise((r) => setTimeout(r, 15));
        return { data: 'pkg-1', error: null };
      });
      tableHandler = async (table) => {
        if (table === 'packages') return { data: SAMPLE_PACKAGE_ROW, error: null };
        return { data: [], error: null };
      };

      const [resA, resB] = await Promise.all([
        updateAdminPackage('pkg-1', { title: 'Concurrent Update A' }),
        updateAdminPackage('pkg-1', { title: 'Concurrent Update B' }),
      ]);

      expect(resA.id).toBe('pkg-1');
      expect(resB.id).toBe('pkg-1');
      expect(capturedUpdates).toHaveLength(2);
      expect(capturedUpdates.map((u) => (u.p_updates as { title: string }).title).sort()).toEqual([
        'Concurrent Update A',
        'Concurrent Update B',
      ]);
    });

    it('migration 009 defines pg_trgm, partial sort indexes, FOR UPDATE row locking, and service_role-only RPC grants', () => {
      const migrationPath = resolve(
        __dirname,
        '../supabase/migrations/009_phase2_indexes_and_atomic_rpcs.sql'
      );
      const sql = readFileSync(migrationPath, 'utf8');

      expect(sql).toContain('CREATE EXTENSION IF NOT EXISTS pg_trgm');
      expect(sql).toContain('USING gin');
      expect(sql).toContain('WHERE is_published = TRUE');
      expect(sql).toContain('CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()');
      expect(sql).toContain('CREATE OR REPLACE FUNCTION public.create_package_atomic');
      expect(sql).toContain('CREATE OR REPLACE FUNCTION public.update_package_atomic');
      expect(sql).toContain('FOR UPDATE');
      expect(sql).toContain('REVOKE ALL ON FUNCTION public.update_package_atomic');
      expect(sql).toContain('GRANT EXECUTE ON FUNCTION public.update_package_atomic');
      expect(sql).toContain('TO service_role');
    });
  });

  // ==========================================================================
  // 2. Caching Strategy: Scoped Prefix Invalidation, Coalescing, LRU & Offers
  // ==========================================================================
  describe('Catalog Cache Invalidation, Coalescing & Offer Freshness', () => {
    it('coalesces concurrent misses on the same key into a single loader call', async () => {
      let loaderCalls = 0;
      const loader = async () => {
        loaderCalls += 1;
        await new Promise((r) => setTimeout(r, 20));
        return { ok: true };
      };

      const results = await Promise.all([
        cachedCatalogQuery('tours:list:en', loader),
        cachedCatalogQuery('tours:list:en', loader),
        cachedCatalogQuery('tours:list:en', loader),
      ]);

      expect(loaderCalls).toBe(1);
      expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    });

    it('invalidates only targeted prefixes without evicting or blocking unrelated catalog caches', async () => {
      let toursLoads = 0;
      let inquiryLoads = 0;

      await cachedCatalogQuery('tours:list:en', async () => {
        toursLoads += 1;
        return ['tour-1'];
      });
      await cachedCatalogQuery('admin:inquiries:list', async () => {
        inquiryLoads += 1;
        return ['inq-1'];
      });

      // Start an in-flight load for an unrelated catalog key
      let resolveInFlightDest!: (val: string[]) => void;
      const inFlightDestPromise = cachedCatalogQuery(
        'destinations:list:en',
        () => new Promise<string[]>((resolve) => { resolveInFlightDest = resolve; })
      );

      // Invalidate ONLY admin:inquiries while destinations:list:en is in flight
      invalidateCatalogCacheByPrefix('admin:inquiries');

      // Resolve unrelated in-flight load — it MUST still populate the cache!
      resolveInFlightDest(['cairo-giza']);
      await inFlightDestPromise;

      // tours:list:en & destinations:list:en must still be cached (0 extra loads)
      await cachedCatalogQuery('tours:list:en', async () => {
        toursLoads += 1;
        return ['tour-2'];
      });
      let destReloads = 0;
      const destVal = await cachedCatalogQuery('destinations:list:en', async () => {
        destReloads += 1;
        return ['reloaded'];
      });

      expect(toursLoads).toBe(1);
      expect(destReloads).toBe(0);
      expect(destVal).toEqual(['cairo-giza']);

      // Targeted admin:inquiries:list MUST reload
      const reloadedInquiries = await cachedCatalogQuery('admin:inquiries:list', async () => {
        inquiryLoads += 1;
        return ['inq-2'];
      });
      expect(inquiryLoads).toBe(2);
      expect(reloadedInquiries).toEqual(['inq-2']);
    });

    it('prevents stale writes when a matching prefix is invalidated while its loader is in flight', async () => {
      let resolveStale!: (val: string) => void;
      const stalePromise = cachedCatalogQuery(
        'reviews:approved',
        () => new Promise<string>((resolve) => { resolveStale = resolve; })
      );

      invalidateCatalogCacheByPrefix('reviews:');
      resolveStale('stale-reviews');
      expect(await stalePromise).toBe('stale-reviews');

      // Cache must NOT have stored 'stale-reviews'; next read runs fresh loader
      const fresh = await cachedCatalogQuery('reviews:approved', async () => 'fresh-reviews');
      expect(fresh).toBe('fresh-reviews');
    });

    it('evicts least-recently-used keys when capacity (250) is exceeded', async () => {
      for (let i = 0; i < 250; i += 1) {
        await cachedCatalogQuery(`item:${i}`, async () => `val-${i}`);
      }
      // Touch item:0 so item:1 becomes the true LRU entry
      await cachedCatalogQuery('item:0', async () => 'should-not-reload');
      // Insert 251st entry -> evicts item:1, NOT item:0
      await cachedCatalogQuery('item:250', async () => 'val-250');

      expect(getCatalogCacheStats().entries).toBe(250);

      let item0Reloaded = false;
      let item1Reloaded = false;
      await cachedCatalogQuery('item:0', async () => {
        item0Reloaded = true;
        return 'reloaded-0';
      });
      await cachedCatalogQuery('item:1', async () => {
        item1Reloaded = true;
        return 'reloaded-1';
      });

      expect(item0Reloaded).toBe(false);
      expect(item1Reloaded).toBe(true);
    });

    it('evaluates special_offers starts_at/ends_at windows live even when cached', async () => {
      const now = Date.now();
      const soonExpiringIso = new Date(now + 40).toISOString();
      const futureStartIso = new Date(now + 60_000).toISOString();

      tableHandler = async (table) => {
        if (table === 'special_offers') {
          return {
            data: [
              {
                id: 'offer-expiring',
                slug: 'flash-sale',
                title: 'Flash Sale',
                discount_label: '20% OFF',
                discount_percent: 20,
                description: 'Limited offer',
                validity_label: 'Today',
                category: 'Tours',
                badge: 'Flash',
                image_url: 'https://cdn.example.com/offer.jpg',
                original_price: 200,
                discounted_price: 160,
                target_type: 'tour',
                target_slug: 'tour-1',
                starts_at: new Date(now - 60_000).toISOString(),
                ends_at: soonExpiringIso,
                is_active: true,
                sort_order: 0,
                translations: {},
                created_at: new Date(now - 120_000).toISOString(),
                updated_at: new Date(now - 120_000).toISOString(),
              },
              {
                id: 'offer-future',
                slug: 'upcoming-sale',
                title: 'Upcoming',
                discount_label: '10% OFF',
                discount_percent: 10,
                description: 'Future offer',
                validity_label: 'Tomorrow',
                category: 'Tours',
                badge: null,
                image_url: 'https://cdn.example.com/offer2.jpg',
                original_price: 200,
                discounted_price: 180,
                target_type: 'tour',
                target_slug: 'tour-2',
                starts_at: futureStartIso,
                ends_at: null,
                is_active: true,
                sort_order: 1,
                translations: {},
                created_at: new Date(now - 120_000).toISOString(),
                updated_at: new Date(now - 120_000).toISOString(),
              },
            ],
            error: null,
          };
        }
        return { data: [], error: null };
      };

      const mapBefore = await getActiveOffersMap('en', { slimTranslations: true });
      expect(mapBefore.has('tour:tour-1')).toBe(true);
      expect(mapBefore.has('tour:tour-2')).toBe(false);

      // Wait until offer-expiring passes ends_at — served from cache, yet filtered live!
      await new Promise((r) => setTimeout(r, 60));
      const mapAfter = await getActiveOffersMap('en', { slimTranslations: true });
      expect(mapAfter.has('tour:tour-1')).toBe(false);
      // Confirm DB was only hit ONCE (served from cache, filtered dynamically!)
      expect(queryLog.filter((q) => q.table === 'special_offers')).toHaveLength(1);
    });
  });

  // ==========================================================================
  // 3. Pagination, Search Projection & Admin Stats RPC
  // ==========================================================================
  describe('Pagination, Search Optimization & Admin Stats RPC', () => {
    it('preserves { data, total } contract when page/limit omitted and paginates when supplied', () => {
      const items = [1, 2, 3, 4, 5];

      const unpaginated = applyOptionalPagination(items, {});
      expect(unpaginated).toEqual({ data: items, total: 5 });
      expect('pagination' in unpaginated).toBe(false);

      const page1 = applyOptionalPagination(items, { page: 1, limit: 2 });
      expect(page1).toEqual({
        data: [1, 2],
        total: 5,
        pagination: { page: 1, limit: 2, total: 5, totalPages: 3, hasMore: true },
      });

      const page3 = applyOptionalPagination(items, { page: 3, limit: 2 });
      expect(page3).toEqual({
        data: [5],
        total: 5,
        pagination: { page: 3, limit: 2, total: 5, totalPages: 3, hasMore: false },
      });
    });

    it('searchCatalog avoids select("*"), applies per-category .limit(), and caches repeated searches', async () => {
      tableHandler = async () => ({ data: [], error: null });

      const first = await searchCatalog(
        { q: 'cairo', type: 'all', lang: 'en', limit: 7 },
        { slimTranslations: true }
      );
      expect(first.total).toBe(0);

      const searchQueries = queryLog.filter((q) => q.op === 'select');
      expect(searchQueries).toHaveLength(6);
      for (const q of searchQueries) {
        expect(q.selectCols).toBeDefined();
        expect(q.selectCols).not.toBe('*');
        expect(q.limit).toBe(7);
      }

      // Second identical search hits SWR cache (0 additional DB calls)
      await searchCatalog(
        { q: 'cairo', type: 'all', lang: 'en', limit: 7 },
        { slimTranslations: true }
      );
      expect(queryLog.filter((q) => q.op === 'select')).toHaveLength(6);
    });

    it('getAdminStats collapses 16 counts into 1 RPC call and falls back cleanly on PGRST202', async () => {
      rpcMock.mockResolvedValueOnce({
        data: {
          catalog: {
            destinations: { total: 12, published: 10 },
            tours: { total: 24, published: 20 },
            packages: { total: 8, published: 7 },
            cruises: { total: 6, published: 6 },
            experiences: { total: 15, published: 12 },
            journalArticles: { total: 9, published: 8 },
          },
          activeSpecialOffers: 4,
          pendingReviews: 2,
          newInquiries: 5,
          newTripPlans: 3,
        },
        error: null,
      });

      const stats = await getAdminStats();
      expect(rpcMock).toHaveBeenCalledWith('get_admin_dashboard_stats');
      expect(stats.catalog.tours).toEqual({ total: 24, published: 20 });
      expect(stats.newInquiries).toBe(5);
      expect(stats.pendingReviews).toBe(2);
      expect(queryLog).toHaveLength(0);

      // Test PGRST202 fallback when migration 009 is not yet installed
      invalidateCatalogCache();
      rpcMock.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST202', message: 'Function not found' },
      });
      tableHandler = async () => ({ data: null, error: null, count: 3 });

      const fallbackStats = await getAdminStats();
      expect(fallbackStats.catalog.destinations).toEqual({ total: 3, published: 3 });
      expect(fallbackStats.newInquiries).toBe(3);
      expect(queryLog.length).toBe(16);
    });
  });

  // ==========================================================================
  // 4. External Service Failure, Retries, Timeouts & Compression
  // ==========================================================================
  describe('External Service Resilience, Timeouts & Compression', () => {
    it('retries idempotent GET requests on HTTP 503 and succeeds without duplicating writes', async () => {
      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce(new Response('Service Unavailable', { status: 503 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

      const resilientFetch = createResilientSupabaseFetch({
        timeoutMs: 1000,
        maxRetries: 2,
        baseDelayMs: 5,
        fetchImpl: mockFetch as unknown as typeof fetch,
      });

      const res = await resilientFetch('https://mock.supabase.co/rest/v1/tours', { method: 'GET' });
      expect(res.status).toBe(200);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('NEVER retries non-idempotent POST, PATCH, or DELETE requests on 503 or network error', async () => {
      for (const method of ['POST', 'PATCH', 'DELETE'] as const) {
        const mockFetch = vi
          .fn()
          .mockResolvedValue(new Response('Service Unavailable', { status: 503 }));

        const resilientFetch = createResilientSupabaseFetch({
          timeoutMs: 1000,
          maxRetries: 2,
          baseDelayMs: 5,
          fetchImpl: mockFetch as unknown as typeof fetch,
        });

        const res = await resilientFetch('https://mock.supabase.co/rest/v1/inquiries', {
          method,
          body: JSON.stringify({ test: true }),
        });

        expect(res.status).toBe(503);
        expect(mockFetch).toHaveBeenCalledTimes(1);
      }
    });

    it('aborts hanging Supabase requests when timeoutMs elapses', async () => {
      const hangingFetch = vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(init.signal?.reason ?? new Error('Aborted'));
            });
          })
      );

      const resilientFetch = createResilientSupabaseFetch({
        timeoutMs: 30,
        maxRetries: 0,
        baseDelayMs: 5,
        fetchImpl: hangingFetch as unknown as typeof fetch,
      });

      await expect(
        resilientFetch('https://mock.supabase.co/rest/v1/tours', { method: 'GET' })
      ).rejects.toThrow(/timed out after 30ms/i);
    });

    it('aborts hanging Cloudinary upload and delete calls with 504 STORAGE_TIMEOUT', async () => {
      const fakeStream = Object.assign(new EventEmitter(), {
        end: vi.fn(),
        destroy: vi.fn(),
      });
      cloudinaryUploadStreamMock.mockReturnValueOnce(fakeStream);

      const fakeFile = {
        buffer: Buffer.from('fake-image-bytes'),
        originalname: 'test.webp',
        mimetype: 'image/webp',
        size: 16,
      } as Express.Multer.File;

      await expect(
        uploadImageToStorage(fakeFile, 'tours', 'admin-1', { timeoutMs: 30 })
      ).rejects.toMatchObject({
        statusCode: 504,
        code: 'STORAGE_TIMEOUT',
      });
      expect(fakeStream.destroy).toHaveBeenCalledTimes(1);

      cloudinaryDestroyMock.mockReturnValueOnce(new Promise(() => undefined));
      await expect(
        deleteImageFromStorage('vibes-of-egypt/tours/abc', { timeoutMs: 30 })
      ).rejects.toMatchObject({
        statusCode: 504,
        code: 'STORAGE_TIMEOUT',
      });
    });

    it('bounds stalled SMTP delivery cleanly without throwing or hanging lead submissions', async () => {
      process.env.SMTP_HOST = 'smtp.example.com';
      process.env.SMTP_PORT = '465';
      process.env.SMTP_SECURE = 'true';
      process.env.SMTP_USER = 'info@vibesofegypt.com';
      process.env.SMTP_PASS = 'test-secret-pass';

      vi.spyOn(nodemailer, 'createTransport').mockReturnValue({
        sendMail: vi.fn(() => new Promise(() => undefined)),
      } as unknown as nodemailer.Transporter);

      const start = Date.now();
      const result = await sendAdminInquiryNotification(
        {
          inquiryCategory: 'Contact Inquiry',
          customerName: 'Layla Hassan',
          customerEmail: 'layla@example.com',
          subject: 'Nile Cruise Inquiry',
          fields: [{ label: 'Full Name', value: 'Layla Hassan' }],
          message: 'Interested in a 5-day cruise.',
        },
        { allowInTest: true, timeoutMs: 40 }
      );
      const elapsed = Date.now() - start;

      expect(result.delivered).toBe(false);
      expect(result.provider).toBe('smtp');
      expect(result.error).toMatch(/timed out after 40ms/i);
      expect(elapsed).toBeLessThan(300);
    });

    it('nonBlocking read-time translation returns immediately and preserves slim single-lang rows', async () => {
      const slowProvider = {
        name: 'slow-mock',
        translateBatch: vi.fn(async (texts: string[], _src: string, tgt: string) => {
          await new Promise((r) => setTimeout(r, 120));
          return texts.map((t) => `[${tgt}] ${t}`);
        }),
      };
      setTranslationProviderForTesting(slowProvider);

      tableHandler = async (table, op) => {
        if (table === 'destinations' && op === 'select') {
          return {
            data: {
              translations: {
                ar: { name: 'القاهرة' },
                fr: { name: 'Le Caire' },
              },
            },
            error: null,
          };
        }
        return { data: null, error: null };
      };

      const slimRow = {
        id: 'dest-slim-1',
        name: 'Cairo',
        tagline: 'City of a Thousand Minarets',
        description: 'Historic capital of Egypt.',
        category: 'Ancient Wonders',
        highlights: ['Giza Pyramids'],
        translations: {} as TranslationsMap,
      };

      const start = Date.now();
      await ensureRowsTranslatedForLang('destinations', [slimRow], 'de', { nonBlocking: true });
      const returnLatencyMs = Date.now() - start;

      // Must return immediately without waiting for the 120ms provider
      expect(returnLatencyMs).toBeLessThan(60);

      // Wait for background completion and verify slim row only got 'de' (NOT 'ar'/'fr' bloat!)
      await new Promise((r) => setTimeout(r, 180));
      expect(slimRow.translations.de?.name).toBe('[de] Cairo');
      expect(slimRow.translations.ar).toBeUndefined();
      expect(slimRow.translations.fr).toBeUndefined();
    });

    it('parses Accept-Encoding q-values and respects explicit br;q=0 rejections', () => {
      expect(getEncodingQuality('gzip, deflate, br', 'br')).toBe(1);
      expect(getEncodingQuality('gzip, br;q=0', 'br')).toBe(0);
      expect(getEncodingQuality('gzip, br;q=0', 'gzip')).toBe(1);
      expect(getEncodingQuality('br;q=0.5, gzip;q=0.9', 'br')).toBe(0.5);
      expect(getEncodingQuality('br;q=0.5, gzip;q=0.9', 'gzip')).toBe(0.9);
      expect(getEncodingQuality('identity', 'gzip')).toBe(0);
    });
  });
});

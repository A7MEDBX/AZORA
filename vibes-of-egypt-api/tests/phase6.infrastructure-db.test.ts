import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-min-32-chars-12345';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://mock.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'mock-service-role-key';

let mockRangeCalls: Array<{ table: string; from: number; to: number }> = [];
let mockDbHealthy = true;
let mockRpcDeployed = true;
const mockRevokedTokenRows = new Map<string, { jti: string; expires_at: string }>();

function makePhase6Builder(table: string) {
  let selectOpts: { count?: string; head?: boolean } | undefined;
  let eqJti: string | undefined;
  const builder: Record<string, unknown> = {
    select: vi.fn((_cols?: string, opts?: { count?: string; head?: boolean }) => {
      selectOpts = opts;
      return builder;
    }),
    upsert: vi.fn((payload: { jti: string; expires_at: string }) => {
      if (table === 'revoked_admin_tokens' && payload?.jti) {
        mockRevokedTokenRows.set(payload.jti, payload);
      }
      return Promise.resolve({ data: payload, error: null });
    }),
    eq: vi.fn((col: string, val: unknown) => {
      if (col === 'jti' && typeof val === 'string') eqJti = val;
      return builder;
    }),
    gt: vi.fn(() => builder),
    or: vi.fn(() => builder),
    order: vi.fn(() => builder),
    limit: vi.fn(() => builder),
    maybeSingle: vi.fn(async () => {
      if (table === 'revoked_admin_tokens' && eqJti) {
        return { data: mockRevokedTokenRows.get(eqJti) ?? null, error: null };
      }
      return { data: null, error: null };
    }),
    range: vi.fn((from: number, to: number) => {
      mockRangeCalls.push({ table, from, to });
      return builder;
    }),
    then: (resolve: (val: unknown) => void) => {
      if (!mockDbHealthy) {
        return Promise.resolve({ data: null, count: null, error: { message: 'connection refused' } }).then(resolve);
      }
      if (selectOpts?.head) {
        return Promise.resolve({ data: null, count: 21, error: null }).then(resolve);
      }
      if (table === 'inquiries') {
        return Promise.resolve({
          data: [
            {
              id: 'inq-1001',
              full_name: 'Amina Hassan',
              email: 'amina@example.com',
              phone: null,
              country: 'Egypt',
              subject: 'Luxor Private Tour',
              message: 'Looking for a 3-day Luxor itinerary.',
              inquiry_type: 'tour',
              target_slug: null,
              target_title: null,
              preferred_travel_date: null,
              travelers_count: 2,
              preferred_language: 'en',
              status: 'new',
              created_at: '2026-12-30T10:00:00Z',
            },
          ],
          count: 1500,
          error: null,
        }).then(resolve);
      }
      if (table === 'trip_plans') {
        return Promise.resolve({
          data: [
            {
              id: 'tp-1001',
              destinations: ['Cairo', 'Luxor'],
              travel_start_date: null,
              travel_end_date: null,
              is_dates_flexible: true,
              duration_days: 7,
              adults_count: 2,
              children_count: 0,
              interests: ['History'],
              travel_style: 'Classic Luxury',
              budget_per_person: '$3000+',
              full_name: 'Omar Khaled',
              email: 'omar@example.com',
              phone: '+201000000000',
              country: 'UK',
              additional_notes: null,
              preferred_language: 'en',
              request_mode: 'custom',
              target_type: null,
              target_slug: null,
              target_title: null,
              status: 'new',
              created_at: '2026-12-30T10:00:00Z',
            },
          ],
          count: 1250,
          error: null,
        }).then(resolve);
      }
      if (table === 'reviews') {
        return Promise.resolve({
          data: [
            {
              id: 'rev-1001',
              author_name: 'Clara',
              author_location: 'Germany',
              author_avatar_url: null,
              title: 'Unforgettable',
              rating: 5,
              review_date: '2026-12-28',
              comment: 'Private Egyptologist made every temple come alive.',
              entity_type: 'tour',
              entity_slug: 'luxor-west-bank',
              entity_title: 'Luxor West Bank',
              is_approved: true,
              is_featured: true,
              created_at: '2026-12-28T12:00:00Z',
            },
          ],
          count: 1400,
          error: null,
        }).then(resolve);
      }
      return Promise.resolve({ data: [], count: 0, error: null }).then(resolve);
    },
  };
  return builder;
}

vi.mock('../src/config/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/config/supabase')>();
  return {
    ...actual,
    getSupabaseClient: () => ({
      from: vi.fn((table: string) => makePhase6Builder(table)),
      rpc: vi.fn(async () =>
        mockRpcDeployed
          ? { data: { catalog: {} }, error: null }
          : { data: null, error: { code: 'PGRST202', message: 'Function not found' } }
      ),
    }),
  };
});

import app from '../src/app';
import { parseAndValidateEnv } from '../src/config/env';
import { mapJournalArticle } from '../src/mappers/journal.mapper';
import { mapSpecialOffer } from '../src/mappers/offer.mapper';
import { errorHandler } from '../src/middleware/errorHandler';
import { normalizeMediaAssetFolder } from '../src/scripts/auditOrphanMedia';
import {
  clearRevokedAdminTokensForTests,
  isAdminTokenRevokedAsync,
  revokeAdminTokenAsync,
} from '../src/services/admin/auth.admin.service';
import { listAdminInquiriesPaginated } from '../src/services/admin/inquiry.admin.service';
import { listAdminReviewsPaginated } from '../src/services/admin/review.admin.service';
import { listAdminTripPlansPaginated } from '../src/services/admin/tripPlan.admin.service';
import { drainBackgroundTasks, trackBackgroundTask } from '../src/utils/backgroundTasks';
import { invalidateCatalogCache } from '../src/utils/catalogCache';
import { redactPiiString, sanitizeLogValue } from '../src/utils/logger';
import {
  JOURNAL_BASE_COLS,
  JOURNAL_SEARCH_COLS,
  OFFER_BASE_COLS,
} from '../src/utils/supabaseSelect';

describe('Phase 6 — Database & Infrastructure Hardening Suite', () => {
  const originalVercelEnv = process.env.VERCEL_ENV;

  beforeEach(() => {
    mockRangeCalls = [];
    mockDbHealthy = true;
    mockRpcDeployed = true;
    mockRevokedTokenRows.clear();
    clearRevokedAdminTokensForTests();
    invalidateCatalogCache();
  });

  afterEach(() => {
    if (originalVercelEnv === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = originalVercelEnv;
    }
  });

  describe('1. DB-01 & DB-04 — Schema Column Alignment & Gallery Normalization', () => {
    it('omits non-existent sort_order from JOURNAL_SEARCH_COLS and includes gallery in OFFER/JOURNAL base cols', () => {
      expect(JOURNAL_SEARCH_COLS.split(',').map((s) => s.trim())).not.toContain('sort_order');
      expect(OFFER_BASE_COLS.split(',').map((s) => s.trim())).toContain('gallery');
      expect(JOURNAL_BASE_COLS.split(',').map((s) => s.trim())).toContain('gallery');
    });

    it('falls back to legacy translations._gallery and strips _gallery from mapped translations', () => {
      const offer = mapSpecialOffer({
        id: 'off-1',
        slug: 'winter-nile',
        title: 'Winter Nile Offer',
        discount_label: '20% OFF',
        description: 'Seasonal cruise discount',
        original_price: 2000,
        discounted_price: 1600,
        validity_label: 'Dec 2026',
        image_url: 'https://res.cloudinary.com/demo/cover.jpg',
        gallery: [],
        category: 'Cruises',
        badge: 'Limited',
        target_type: 'cruise',
        target_slug: 'sanctuary-nile',
        starts_at: null,
        ends_at: null,
        is_active: true,
        sort_order: 1,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        translations: {
          _gallery: ['https://res.cloudinary.com/demo/g1.jpg'] as unknown as Record<string, unknown>,
          ar: { title: 'عرض النيل الشتوي' },
        },
      });
      expect(offer.gallery).toEqual(['https://res.cloudinary.com/demo/g1.jpg']);
      expect(offer.translations).toEqual({ ar: { title: 'عرض النيل الشتوي' } });

      const article = mapJournalArticle({
        id: 'j-1',
        slug: 'best-time-egypt',
        title: 'Best Time to Visit Egypt',
        excerpt: 'Seasonal guide for travelers.',
        image_url: 'https://res.cloudinary.com/demo/j-cover.jpg',
        gallery: ['https://res.cloudinary.com/demo/real-g1.jpg'],
        category: 'Guides',
        read_time: '5 min read',
        published_date: '2026-10-01',
        author_name: 'Nadia',
        author_role: 'Editor',
        author_avatar_url: null,
        content: ['Paragraph 1'],
        tags: ['Egypt'],
        is_featured: true,
        is_published: true,
        created_at: '2026-10-01T00:00:00Z',
        updated_at: '2026-10-01T00:00:00Z',
        translations: {
          _gallery: ['https://res.cloudinary.com/demo/stale.jpg'] as unknown as Record<string, unknown>,
          fr: { title: 'Meilleur moment pour visiter l Egypte' },
        },
      });
      // Dedicated gallery column takes precedence over legacy _gallery
      expect(article.gallery).toEqual(['https://res.cloudinary.com/demo/real-g1.jpg']);
      expect(article.translations).toEqual({ fr: { title: 'Meilleur moment pour visiter l Egypte' } });
    });
  });

  describe('2. INFRA-01 — VERCEL_ENV=production Precedence & TRUST_PROXY Default', () => {
    const prodCreds = {
      JWT_SECRET: 'a-very-strong-random-production-secret-at-least-64-chars-long-9999',
      CORS_ORIGIN: 'https://vibesofegypt.com,https://vibes-of-egypt-dash.vercel.app',
      SUPABASE_URL: 'https://project-ref.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role-key-example',
    };

    it('overrides a stale NODE_ENV=development when VERCEL_ENV=production and defaults TRUST_PROXY to 1', () => {
      const parsed = parseAndValidateEnv({
        ...prodCreds,
        NODE_ENV: 'development',
        VERCEL_ENV: 'production',
      });
      expect(parsed.NODE_ENV).toBe('production');
      expect(parsed.TRUST_PROXY_SETTING).toBe(1);
    });

    it('rejects weak JWT_SECRET when VERCEL_ENV=production even if NODE_ENV=development', () => {
      expect(() =>
        parseAndValidateEnv({
          ...prodCreds,
          NODE_ENV: 'development',
          VERCEL_ENV: 'production',
          JWT_SECRET: 'voe-dev-jwt-secret-change-in-production-min-32-chars',
        })
      ).toThrow(/JWT_SECRET/i);
    });
  });

  describe('3. INFRA-04 & CDN-01 — Error Cache-Control Override & Conditional Vary', () => {
    it('forces Cache-Control: private, no-store on 500 errors even if public headers were set earlier', async () => {
      process.env.VERCEL_ENV = 'production';
      const errApp = express();
      errApp.get('/public-crash', (_req, res) => {
        res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
        throw new Error('Internal DB socket details');
      });
      errApp.use(errorHandler);

      const res = await request(errApp).get('/public-crash');
      expect(res.status).toBe(500);
      expect(res.headers['cache-control']).toBe('private, no-store');
      expect(res.body.error.message).toBe('An unexpected error occurred');
    });

    it('omits Accept-Language from Vary when ?lang= is explicitly specified, preventing CDN cache fragmentation', async () => {
      const explicitLangRes = await request(app).get('/api/reviews?lang=en');
      expect(explicitLangRes.status).toBe(200);
      expect(explicitLangRes.headers.vary).toMatch(/Origin/i);
      expect(explicitLangRes.headers.vary).not.toMatch(/Accept-Language/i);

      const negotiatedLangRes = await request(app).get('/api/reviews');
      expect(negotiatedLangRes.status).toBe(200);
      expect(negotiatedLangRes.headers.vary).toMatch(/Accept-Language/i);
    });
  });

  describe('4. OBS-01 — Readiness Probe, X-Request-Id & Log PII Redaction', () => {
    it('returns X-Request-Id on /api/health and reports ready/degraded status on /api/health/ready', async () => {
      const liveness = await request(app)
        .get('/api/health')
        .set('X-Request-Id', 'req-phase6-check-01');
      expect(liveness.status).toBe(200);
      expect(liveness.headers['x-request-id']).toBe('req-phase6-check-01');
      expect(liveness.body.status).toBe('ok');
      expect(typeof liveness.body.uptimeSec).toBe('number');

      const ready = await request(app).get('/api/health/ready');
      expect(ready.status).toBe(200);
      expect(ready.headers['cache-control']).toBe('private, no-store');
      expect(ready.body.status).toBe('ready');
      expect(ready.body.dependencies.database).toBe('up');
      expect(ready.body.dependencies.atomicRpcsDeployed).toBe(true);

      mockDbHealthy = false;
      const degraded = await request(app).get('/api/health/ready');
      expect(degraded.status).toBe(503);
      expect(degraded.body.status).toBe('degraded');
      expect(degraded.body.dependencies.database).toBe('down');
    });

    it('redacts sensitive keys and inline email addresses from structured log payloads', () => {
      expect(redactPiiString('SMTP replyTo=guest.vip@example.com failed')).toBe(
        'SMTP replyTo=[redacted-email] failed'
      );
      const sanitized = sanitizeLogValue({
        event: 'test',
        replyTo: 'customer@example.com',
        authorization: 'Bearer secret.jwt.token',
        nested: { password: 'Password123!', message: 'Contact alice@domain.org' },
      }) as Record<string, unknown>;

      expect(sanitized.replyTo).toBe('[redacted]');
      expect(sanitized.authorization).toBe('[redacted]');
      expect((sanitized.nested as Record<string, unknown>).password).toBe('[redacted]');
      expect((sanitized.nested as Record<string, unknown>).message).toBe(
        'Contact [redacted-email]'
      );
    });
  });

  describe('5. INFRA-02 — Serverless Supabase JWT Revocation & Background Task Draining', () => {
    it('persists revoked admin JTI to Supabase revoked_admin_tokens and enforces it across fresh isolates without Redis', async () => {
      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      await revokeAdminTokenAsync('jti-cross-isolate-1', futureExp, { useDatabaseInTest: true });

      // Simulate a cold Vercel serverless isolate with an empty in-memory revocation map
      clearRevokedAdminTokensForTests();

      const revoked = await isAdminTokenRevokedAsync('jti-cross-isolate-1', {
        useDatabaseInTest: true,
      });
      expect(revoked).toBe(true);

      const unknownRevoked = await isAdminTokenRevokedAsync('jti-never-revoked', {
        useDatabaseInTest: true,
      });
      expect(unknownRevoked).toBe(false);
    });

    it('tracks and drains active background promises cleanly on shutdown', async () => {
      let finished = false;
      trackBackgroundTask(
        'test-job',
        new Promise<void>((resolve) => {
          setTimeout(() => {
            finished = true;
            resolve();
          }, 25);
        })
      );

      const outcome = await drainBackgroundTasks(1_000);
      expect(outcome).toEqual({ drained: true, remaining: 0 });
      expect(finished).toBe(true);
    });
  });

  describe('6. SCALE-01 — True SQL .range() Pagination Beyond 1,000 Rows', () => {
    it('pushes .range(from, to) to Supabase for inquiries, trip_plans, and reviews', async () => {
      const inq = await listAdminInquiriesPaginated({ page: 51, limit: 25 });
      expect(inq.total).toBe(1500);
      expect(inq.pagination).toEqual({
        page: 51,
        limit: 25,
        total: 1500,
        totalPages: 60,
        hasMore: true,
      });

      const tp = await listAdminTripPlansPaginated({ page: 2, limit: 50 });
      expect(tp.total).toBe(1250);
      expect(tp.pagination?.totalPages).toBe(25);

      const rev = await listAdminReviewsPaginated({ page: 3, limit: 20 });
      expect(rev.total).toBe(1400);
      expect(rev.pagination?.hasMore).toBe(true);

      expect(mockRangeCalls).toEqual([
        { table: 'inquiries', from: 1250, to: 1274 },
        { table: 'trip_plans', from: 50, to: 99 },
        { table: 'reviews', from: 40, to: 59 },
      ]);
    });
  });

  describe('7. Migration 010, Media Folder Normalization & IaC Verification', () => {
    const repoRoot = path.resolve(__dirname, '../..');

    it('migration 010 reconciles all 12 undocumented columns, triggers, outbox, and PII grants', () => {
      const sql = fs.readFileSync(
        path.join(
          repoRoot,
          'vibes-of-egypt-api/supabase/migrations/010_phase6_reconcile_and_hardening.sql'
        ),
        'utf8'
      );

      for (const table of [
        'destinations',
        'tours',
        'packages',
        'package_itinerary_days',
        'cruises',
        'experiences',
        'special_offers',
        'journal_articles',
      ]) {
        expect(sql).toContain(`ALTER TABLE public.${table}`);
      }
      expect(sql).toContain('ADD COLUMN IF NOT EXISTS request_mode');
      expect(sql).toContain('ADD COLUMN IF NOT EXISTS target_type');
      expect(sql).toContain('ADD COLUMN IF NOT EXISTS target_slug');
      expect(sql).toContain('ADD COLUMN IF NOT EXISTS target_title');
      expect(sql).toContain('SET search_path = public');
      expect(sql).toContain('trg_site_pages_set_updated_at');
      expect(sql).toContain('trg_reviews_sync_entity_stats');
      expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.notification_outbox');
      expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.revoked_admin_tokens');
      expect(sql).toContain('idx_special_offers_active_order');
      expect(sql).toContain("translations - '_gallery'");
      expect(sql).toContain('REVOKE SELECT ON TABLE public.reviews FROM anon, authenticated');
    });

    it('normalizes inconsistent media_assets folder paths cleanly', () => {
      expect(normalizeMediaAssetFolder('vibes-of-egypt/destinations')).toBe('destinations');
      expect(normalizeMediaAssetFolder('vibes-of-egypt/special-offers')).toBe('offers');
      expect(normalizeMediaAssetFolder('tours')).toBe('tours');
      expect(normalizeMediaAssetFolder('vibes-of-egypt/about')).toBe('about');
    });

    it('includes API Vercel fra1 config, non-root Dockerfile, synced root vercel.json, and CI migration replay', () => {
      const apiVercel = JSON.parse(
        fs.readFileSync(path.join(repoRoot, 'vibes-of-egypt-api/vercel.json'), 'utf8')
      ) as { regions?: string[]; rewrites?: unknown[] };
      expect(apiVercel.regions).toEqual(['fra1']);
      expect(Array.isArray(apiVercel.rewrites)).toBe(true);

      const rootVercel = JSON.parse(
        fs.readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8')
      ) as { trailingSlash?: boolean };
      expect(rootVercel.trailingSlash).toBe(false);

      const dockerfile = fs.readFileSync(
        path.join(repoRoot, 'vibes-of-egypt-api/Dockerfile'),
        'utf8'
      );
      expect(dockerfile).toContain('USER node');
      expect(dockerfile).toContain('HEALTHCHECK');

      const ciYaml = fs.readFileSync(
        path.join(repoRoot, '.github/workflows/ci.yml'),
        'utf8'
      );
      expect(ciYaml).toContain('db-migrations');
      expect(ciYaml).toContain('postgres:16-alpine');
      expect(ciYaml).toContain('has_column_privilege');
    });
  });
});

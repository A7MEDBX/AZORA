import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';

// Ensure test env vars are set before importing app
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-min-32-chars-12345';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://mock.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'mock-service-role-key';

// Chainable Supabase query mock helper
interface MockResponse {
  data: unknown;
  error: unknown;
  count?: number | null;
}

const tableResponses = new Map<string, MockResponse>();

function makeBuilder(table: string) {
  const getResp = (): MockResponse =>
    tableResponses.get(table) ?? { data: [], error: null, count: 0 };

  const builder: Record<string, unknown> = {};
  const chainMethods = [
    'select',
    'insert',
    'update',
    'delete',
    'eq',
    'neq',
    'gt',
    'gte',
    'lt',
    'lte',
    'ilike',
    'in',
    'or',
    'order',
    'limit',
    'range',
  ];
  for (const m of chainMethods) {
    builder[m] = vi.fn(() => builder);
  }
  builder.single = vi.fn(async () => {
    const resp = getResp();
    const row = Array.isArray(resp.data) ? resp.data[0] ?? null : resp.data;
    return { data: row, error: resp.error };
  });
  builder.maybeSingle = vi.fn(async () => {
    const resp = getResp();
    const row = Array.isArray(resp.data) ? resp.data[0] ?? null : resp.data;
    return { data: row, error: resp.error };
  });
  builder.then = (resolve: (val: MockResponse) => void, reject?: (err: unknown) => void) => {
    return Promise.resolve(getResp()).then(resolve, reject);
  };
  return builder;
}

vi.mock('../src/config/supabase', () => ({
  getSupabaseClient: () => ({
    from: vi.fn((table: string) => makeBuilder(table)),
  }),
}));

vi.mock('../src/middleware/rateLimiter', () => ({
  apiRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  submissionBurstLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  submissionRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  adminLoginRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  getNormalizedClientIp: () => '127.0.0.1',
}));

vi.mock('../src/services/admin/upload.admin.service', () => ({
  uploadImageToCloudinary: vi.fn(async () => ({
    url: 'https://res.cloudinary.com/demo/image/upload/v1/vibes-of-egypt/tours/test.webp',
    publicId: 'vibes-of-egypt/tours/test',
    width: 1200,
    height: 800,
    format: 'webp',
    bytes: 42000,
  })),
  deleteImageFromCloudinary: vi.fn(async () => undefined),
}));

import app from '../src/app';
import { env } from '../src/config/env';
import { ADMIN_JWT_AUDIENCE, ADMIN_JWT_ISSUER } from '../src/services/admin/auth.admin.service';
import { invalidateCatalogCache } from '../src/utils/catalogCache';

function makeAdminToken(role: string = 'admin') {
  return jwt.sign(
    { sub: '00000000-0000-0000-0000-000000000001', email: 'admin@vibesofegypt.com', role },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: '1h',
      issuer: ADMIN_JWT_ISSUER,
      audience: ADMIN_JWT_AUDIENCE,
    }
  );
}

describe('Backend API HTTP Integration Tests (Supertest)', () => {
  beforeEach(() => {
    tableResponses.clear();
    invalidateCatalogCache();
  });

  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  describe('Public Catalog & Search Endpoints', () => {
    it('GET /api/destinations returns mapped published destinations with translations', async () => {
      tableResponses.set('destinations', {
        data: [
          {
            id: 'd-1',
            slug: 'cairo-giza',
            name: 'Cairo & Giza',
            arabic_name: 'القاهرة',
            tagline: 'Timeless Wonders',
            category: 'Ancient',
            image_url: '/images/destinations/cairo-giza.jpg',
            hero_image_url: '/images/destinations/cairo-giza.jpg',
            starting_price: 120,
            short_description: 'Pyramids & GEM',
            description: 'Explore Cairo.',
            highlights: ['Great Pyramids'],
            gallery: [],
            best_time_to_visit: 'Oct - Apr',
            practical_info: {},
            translations: { ar: { name: 'القاهرة والجيزة' } },
            is_featured: true,
            is_published: true,
            sort_order: 1,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
          },
        ],
        error: null,
      });
      tableResponses.set('tours', { data: [{ destination_id: 'd-1' }], error: null });

      const res = await request(app).get('/api/destinations');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].slug).toBe('cairo-giza');
      expect(res.body.data[0].tourCount).toBe(1);
      expect(res.body.data[0].translations).toEqual({ ar: { name: 'القاهرة والجيزة' } });
    });

    it('GET /api/home?lang=en returns aggregated homepage payload with CDN s-maxage cache header', async () => {
      const res = await request(app).get('/api/home?lang=en');
      expect(res.status).toBe(200);
      expect(res.headers['cache-control']).toContain('s-maxage=300');
      expect(res.body.data).toHaveProperty('destinations');
      expect(res.body.data).toHaveProperty('tours');
      expect(res.body.data).toHaveProperty('packages');
      expect(res.body.data).toHaveProperty('cruises');
      expect(res.body.data).toHaveProperty('reviews');
    });

    it('returns 404 when destination slug does not exist or is unpublished', async () => {
      tableResponses.set('destinations', { data: null, error: null });
      const res = await request(app).get('/api/destinations/non-existent-slug');
      expect(res.status).toBe(404);
    });

    it('serves tours, packages, cruises, experiences, special-offers, journal, reviews, and search', async () => {
      for (const endpoint of [
        '/api/tours',
        '/api/packages',
        '/api/cruises',
        '/api/experiences',
        '/api/special-offers',
        '/api/journal',
        '/api/reviews',
        '/api/search?q=cairo',
      ]) {
        const res = await request(app).get(endpoint);
        expect(res.status).toBe(200);
      }
    });

    it('does NOT expose public GET /api/inquiries or GET /api/trip-plans', async () => {
      const r1 = await request(app).get('/api/inquiries');
      const r2 = await request(app).get('/api/trip-plans');
      expect(r1.status).toBe(404);
      expect(r2.status).toBe(404);
    });
  });

  describe('Lead Capture Endpoints (Inquiries & Dual-Mode Trip Plans)', () => {
    it('POST /api/inquiries returns 201 on valid input and 400 on invalid input', async () => {
      tableResponses.set('inquiries', {
        data: { id: 'inq-1', status: 'new', created_at: '2026-03-01T00:00:00Z' },
        error: null,
      });

      const ok = await request(app).post('/api/inquiries').send({
        fullName: 'Nadia Karim',
        email: 'nadia@example.com',
        message: 'Interested in a private Luxor day tour for two guests.',
        inquiryType: 'general',
      });
      expect(ok.status).toBe(201);
      expect(ok.body.data.id).toBe('inq-1');

      const bad = await request(app).post('/api/inquiries').send({
        fullName: 'N',
        email: 'invalid',
        message: 'short',
      });
      expect(bad.status).toBe(400);
    });

    it('POST /api/trip-plans accepts both specific and custom modes and rejects reversed dates', async () => {
      tableResponses.set('trip_plans', {
        data: { id: 'tp-1', status: 'new', created_at: '2026-03-01T00:00:00Z' },
        error: null,
      });

      const specific = await request(app).post('/api/trip-plans').send({
        fullName: 'Karim Adel',
        email: 'karim@example.com',
        adultsCount: 2,
        childrenCount: 0,
        request_mode: 'specific',
        target_type: 'tour',
        target_slug: 'cairo-pyramids-gem',
        target_title: 'Giza Pyramids & GEM VIP Tour',
      });
      expect(specific.status).toBe(201);
      expect(specific.body.data.id).toBe('tp-1');

      const custom = await request(app).post('/api/trip-plans').send({
        fullName: 'Sophie Laurent',
        email: 'sophie@example.com',
        adultsCount: 2,
        request_mode: 'custom',
        preferredDestinations: ['cairo-giza', 'aswan'],
      });
      expect(custom.status).toBe(201);

      const bad = await request(app).post('/api/trip-plans').send({
        fullName: 'Bad Dates',
        email: 'bad@example.com',
        travelStartDate: '2026-11-15',
        travelEndDate: '2026-11-10',
        adultsCount: 2,
      });
      expect(bad.status).toBe(400);
    });
  });

  describe('Admin Auth Guard & Admin Endpoints', () => {
    it('enforces 401 without JWT, 401 on invalid JWT, 403 on non-admin role, and 200 on valid admin JWT', async () => {
      const noToken = await request(app).get('/api/admin/me');
      expect(noToken.status).toBe(401);

      const badToken = await request(app)
        .get('/api/admin/me')
        .set('Authorization', 'Bearer not-a-valid-jwt');
      expect(badToken.status).toBe(401);

      const nonAdmin = await request(app)
        .get('/api/admin/me')
        .set('Authorization', `Bearer ${makeAdminToken('viewer')}`);
      expect(nonAdmin.status).toBe(403);

      const valid = await request(app)
        .get('/api/admin/me')
        .set('Authorization', `Bearer ${makeAdminToken('admin')}`);
      expect(valid.status).toBe(200);
      expect(valid.body.data.email).toBe('admin@vibesofegypt.com');
      expect(valid.body.data.id).toBe('00000000-0000-0000-0000-000000000001');
    });

    it('serves /api/admin/stats, /api/admin/inquiries, /api/admin/trip-plans, and /api/admin/reviews', async () => {
      const token = makeAdminToken('admin');
      tableResponses.set('trip_plans', {
        data: [
          {
            id: 'tp-99',
            destinations: ['luxor'],
            travel_start_date: null,
            travel_end_date: null,
            is_dates_flexible: true,
            duration_days: 7,
            adults_count: 2,
            children_count: 0,
            interests: ['History'],
            travel_style: 'Ultra Luxury',
            budget_per_person: '$4000',
            full_name: 'Ahmed Ali',
            email: 'ahmed@example.com',
            phone: '+201000000000',
            country: 'Egypt',
            additional_notes: null,
            preferred_language: 'ar',
            request_mode: 'specific',
            target_type: 'tour',
            target_slug: 'luxor-east-west-bank',
            target_title: 'Luxor Masterpiece',
            status: 'new',
            created_at: '2026-03-01T00:00:00Z',
          },
        ],
        error: null,
        count: 1,
      });

      const stats = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${token}`);
      expect(stats.status).toBe(200);

      const notifications = await request(app)
        .get('/api/admin/notifications')
        .set('Authorization', `Bearer ${token}`);
      expect(notifications.status).toBe(200);
      expect(notifications.body.data).toHaveProperty('inquiries');
      expect(notifications.body.data).toHaveProperty('tripPlans');
      expect(notifications.body.data).toHaveProperty('reviews');
      expect(notifications.body.data.tripPlans[0].id).toBe('tp-99');

      const plans = await request(app)
        .get('/api/admin/trip-plans')
        .set('Authorization', `Bearer ${token}`);
      expect(plans.status).toBe(200);
      expect(plans.body.data[0].requestMode).toBe('specific');
      expect(plans.body.data[0].targetTitle).toBe('Luxor Masterpiece');

      const inqs = await request(app)
        .get('/api/admin/inquiries')
        .set('Authorization', `Bearer ${token}`);
      expect(inqs.status).toBe(200);

      const revs = await request(app)
        .get('/api/admin/reviews')
        .set('Authorization', `Bearer ${token}`);
      expect(revs.status).toBe(200);
    });

    it('rejects invalid MIME upload with 400 on /api/admin/uploads/image', async () => {
      const token = makeAdminToken('admin');
      const res = await request(app)
        .post('/api/admin/uploads/image')
        .set('Authorization', `Bearer ${token}`)
        .attach('file', Buffer.from('not an image'), {
          filename: 'malicious.txt',
          contentType: 'text/plain',
        });
      expect(res.status).toBe(400);
    });
  });
});

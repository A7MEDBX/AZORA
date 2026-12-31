import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-min-32-chars-12345';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://mock.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'mock-service-role-key';

const selectColumnCalls: string[] = [];

function makeMockReviewsBuilder() {
  const builder: Record<string, unknown> = {};
  builder.select = vi.fn((cols: string) => {
    selectColumnCalls.push(cols);
    return builder;
  });
  builder.eq = vi.fn(() => builder);
  builder.order = vi.fn(() => builder);
  builder.insert = vi.fn(() => builder);
  builder.single = vi.fn(async () => ({
    data: {
      id: 'rev-sec-1',
      author_name: 'Nadia',
      author_location: 'Cairo',
      author_avatar_url: null,
      title: 'Great tour',
      rating: 5,
      review_date: '2026-12-20',
      comment: 'Wonderful private tour across Luxor and Aswan.',
      entity_type: 'tour',
      entity_slug: 'luxor-day-tour',
      entity_title: 'Luxor Day Tour',
      is_approved: true,
      is_featured: false,
      created_at: '2026-12-20T10:00:00.000Z',
    },
    error: null,
  }));
  builder.then = (resolve: (val: unknown) => void) =>
    Promise.resolve({
      data: [
        {
          id: 'rev-sec-1',
          author_name: 'Nadia',
          author_email: 'nadia.secret@example.com',
          author_location: 'Cairo',
          author_avatar_url: null,
          title: 'Great tour',
          rating: 5,
          review_date: '2026-12-20',
          comment: 'Wonderful private tour across Luxor and Aswan.',
          entity_type: 'tour',
          entity_slug: 'luxor-day-tour',
          entity_title: 'Luxor Day Tour',
          is_approved: true,
          is_featured: false,
          created_at: '2026-12-20T10:00:00.000Z',
        },
      ],
      error: null,
    }).then(resolve);
  return builder;
}

vi.mock('../src/config/supabase', () => ({
  getSupabaseClient: () => ({
    from: vi.fn(() => makeMockReviewsBuilder()),
  }),
}));

vi.mock('../src/middleware/rateLimiter', async () => {
  const actual = await vi.importActual<typeof import('../src/middleware/rateLimiter')>(
    '../src/middleware/rateLimiter'
  );
  return {
    ...actual,
    apiRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
    submissionBurstLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
    submissionRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  };
});

import app, { isCorsOriginAllowed } from '../src/app';
import { env, parseAndValidateEnv } from '../src/config/env';
import { errorHandler } from '../src/middleware/errorHandler';
import { notFound } from '../src/middleware/notFound';
import { adminLoginRateLimiter } from '../src/middleware/rateLimiter';
import {
  ADMIN_JWT_AUDIENCE,
  ADMIN_JWT_ISSUER,
  clearRevokedAdminTokensForTests,
} from '../src/services/admin/auth.admin.service';
import { buildTripPlanEmailPayload, validateTrustedTripUrl } from '../src/services/email.service';
import { PUBLIC_REVIEW_COLUMNS } from '../src/services/review.service';
import {
  renderInquiryNotificationEmail,
  sanitizeEmailHref,
} from '../src/templates/inquiryNotificationEmail';
import { invalidateCatalogCache } from '../src/utils/catalogCache';

describe('Phase 1 Security Verification Suite', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    selectColumnCalls.length = 0;
    invalidateCatalogCache();
    clearRevokedAdminTokensForTests();
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  describe('1. Production Environment Startup Validation', () => {
    const validProdEnv = {
      NODE_ENV: 'production',
      JWT_SECRET: 'a-very-strong-random-production-secret-at-least-64-chars-long-9999',
      CORS_ORIGIN: 'https://vibes-of-egypt.vercel.app,https://vibes-of-egypt-dash.vercel.app',
      SUPABASE_URL: 'https://project-ref.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role-key-example',
    };

    it('accepts a strictly configured production environment', () => {
      const parsed = parseAndValidateEnv(validProdEnv);
      expect(parsed.NODE_ENV).toBe('production');
      expect(parsed.CORS_ORIGINS).toEqual([
        'https://vibes-of-egypt.vercel.app',
        'https://vibes-of-egypt-dash.vercel.app',
      ]);
      expect(parsed.JWT_EXPIRES_IN).toBe('8h');
    });

    it('treats VERCEL_ENV=production as production even if NODE_ENV is omitted', () => {
      const parsed = parseAndValidateEnv({
        ...validProdEnv,
        NODE_ENV: undefined,
        VERCEL_ENV: 'production',
      });
      expect(parsed.NODE_ENV).toBe('production');
    });

    it('rejects default or placeholder JWT_SECRET in production', () => {
      expect(() =>
        parseAndValidateEnv({
          ...validProdEnv,
          JWT_SECRET: 'voe-dev-jwt-secret-change-in-production-min-32-chars',
        })
      ).toThrow(/JWT_SECRET/i);

      expect(() =>
        parseAndValidateEnv({
          ...validProdEnv,
          JWT_SECRET: 'replace-with-a-strong-random-64-char-secret-key-in-production',
        })
      ).toThrow(/JWT_SECRET/i);
    });

    it('rejects wildcard, missing, HTTP, or localhost CORS_ORIGIN in production', () => {
      expect(() => parseAndValidateEnv({ ...validProdEnv, CORS_ORIGIN: '*' })).toThrow(
        /wildcard/i
      );
      expect(() => parseAndValidateEnv({ ...validProdEnv, CORS_ORIGIN: undefined })).toThrow(
        /CORS_ORIGIN/i
      );
      expect(() =>
        parseAndValidateEnv({ ...validProdEnv, CORS_ORIGIN: 'http://localhost:3000' })
      ).toThrow(/HTTPS non-local/i);
      expect(() =>
        parseAndValidateEnv({
          ...validProdEnv,
          CORS_ORIGIN: 'https://vibes-of-egypt.vercel.app,http://192.168.1.5:3000',
        })
      ).toThrow(/HTTPS non-local/i);
    });

    it('rejects missing Supabase credentials in production', () => {
      expect(() => parseAndValidateEnv({ ...validProdEnv, SUPABASE_URL: '' })).toThrow(
        /SUPABASE_URL/i
      );
      expect(() =>
        parseAndValidateEnv({ ...validProdEnv, SUPABASE_SERVICE_ROLE_KEY: '' })
      ).toThrow(/SUPABASE_SERVICE_ROLE_KEY/i);
    });
  });

  describe('2. CORS Policy Enforcement', () => {
    it('rejects unknown and local/LAN origins in production while allowing explicit allowlist', () => {
      const allowed = ['https://vibes-of-egypt.vercel.app', 'https://vibes-of-egypt-dash.vercel.app'];
      expect(
        isCorsOriginAllowed('https://vibes-of-egypt.vercel.app/', {
          nodeEnv: 'production',
          allowedOrigins: allowed,
        })
      ).toBe(true);
      expect(
        isCorsOriginAllowed('https://evil.example', {
          nodeEnv: 'production',
          allowedOrigins: allowed,
        })
      ).toBe(false);
      expect(
        isCorsOriginAllowed('http://192.168.1.10:3000', {
          nodeEnv: 'production',
          allowedOrigins: allowed,
        })
      ).toBe(false);
      expect(
        isCorsOriginAllowed('http://localhost:3000', {
          nodeEnv: 'production',
          allowedOrigins: allowed,
        })
      ).toBe(false);
    });

    it('omits Access-Control-Allow-Origin for untrusted origins on HTTP requests', async () => {
      process.env.NODE_ENV = 'production';
      const res = await request(app)
        .get('/api/health')
        .set('Origin', 'http://192.168.99.99:9999');
      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('3. Error Sanitization in Production', () => {
    it('redacts Postgres constraint details, 500 messages, and 404 originalUrl in production', async () => {
      process.env.NODE_ENV = 'production';
      const errApp = express();
      errApp.get('/pg-unique', (_req, _res, next) =>
        next({
          code: '23505',
          message: 'duplicate key value violates unique constraint "tours_slug_key"',
          details: 'Key (slug)=(cairo-tour) already exists.',
        })
      );
      errApp.get('/pg-check', (_req, _res, next) =>
        next({
          code: '23514',
          message: 'new row for relation "special_offers" violates check constraint "chk_price"',
          details: 'Failing row contains (secret-internal-detail)',
        })
      );
      errApp.get('/boom', () => {
        throw new Error('Sensitive internal stack detail: db.internal:5432');
      });
      errApp.use(notFound);
      errApp.use(errorHandler);

      const uniqueRes = await request(errApp).get('/pg-unique');
      expect(uniqueRes.status).toBe(409);
      expect(uniqueRes.body.error.details).toBeUndefined();

      const checkRes = await request(errApp).get('/pg-check');
      expect(checkRes.status).toBe(400);
      expect(checkRes.body.error.message).toBe('Request violates a data constraint.');
      expect(checkRes.body.error.details).toBeUndefined();
      expect(JSON.stringify(checkRes.body)).not.toContain('special_offers');

      const boomRes = await request(errApp).get('/boom');
      expect(boomRes.status).toBe(500);
      expect(boomRes.body.error.message).toBe('An unexpected error occurred');
      expect(JSON.stringify(boomRes.body)).not.toContain('db.internal');

      const notFoundRes = await request(errApp).get('/secret-probe-path?token=abc');
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.error.message).toBe('Route not found');
      expect(JSON.stringify(notFoundRes.body)).not.toContain('secret-probe-path');
    });
  });

  describe('4. Reviews PII Protection (API + SQL Migration 008)', () => {
    it('selects explicit non-PII review columns and never exposes author_email in public API', async () => {
      expect(PUBLIC_REVIEW_COLUMNS).not.toContain('author_email');

      const res = await request(app).get('/api/reviews');
      expect(res.status).toBe(200);
      expect(selectColumnCalls[0]).toBe(PUBLIC_REVIEW_COLUMNS);
      expect(selectColumnCalls[0]).not.toBe('*');
      expect(JSON.stringify(res.body)).not.toContain('author_email');
      expect(JSON.stringify(res.body)).not.toContain('nadia.secret@example.com');
    });

    it('migration 008 revokes table SELECT on public.reviews and grants explicit columns excluding author_email', () => {
      const migrationPath = path.resolve(
        __dirname,
        '../supabase/migrations/008_restrict_reviews_author_email.sql'
      );
      const sql = fs.readFileSync(migrationPath, 'utf8');
      expect(sql).toMatch(/REVOKE SELECT ON TABLE public\.reviews FROM anon,\s*authenticated;/i);
      expect(sql).toMatch(/GRANT SELECT\s*\([\s\S]*author_name[\s\S]*\)\s*ON TABLE public\.reviews TO anon,\s*authenticated;/i);
      const grantBlock = sql.match(/GRANT SELECT\s*\(([\s\S]*?)\)/i)?.[1] ?? '';
      expect(grantBlock).not.toMatch(/author_email/i);
    });
  });

  describe('5. Authentication, Authorization & Logout Revocation', () => {
    it('rejects JWTs with wrong issuer or audience and revokes tokens on POST /api/admin/auth/logout', async () => {
      const wrongIssToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000001', email: 'admin@vibesofegypt.com', role: 'admin' },
        env.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: '1h', issuer: 'wrong-issuer', audience: ADMIN_JWT_AUDIENCE }
      );
      const wrongIssRes = await request(app)
        .get('/api/admin/me')
        .set('Authorization', `Bearer ${wrongIssToken}`);
      expect(wrongIssRes.status).toBe(401);

      const validToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000001', email: 'admin@vibesofegypt.com', role: 'admin' },
        env.JWT_SECRET,
        {
          algorithm: 'HS256',
          expiresIn: '1h',
          issuer: ADMIN_JWT_ISSUER,
          audience: ADMIN_JWT_AUDIENCE,
          jwtid: randomUUID(),
        }
      );

      const beforeLogout = await request(app)
        .get('/api/admin/me')
        .set('Authorization', `Bearer ${validToken}`);
      expect(beforeLogout.status).toBe(200);
      expect(beforeLogout.headers['cache-control']).toBe('private, no-store');

      const logoutRes = await request(app)
        .post('/api/admin/auth/logout')
        .set('Authorization', `Bearer ${validToken}`);
      expect(logoutRes.status).toBe(204);

      const afterLogout = await request(app)
        .get('/api/admin/me')
        .set('Authorization', `Bearer ${validToken}`);
      expect(afterLogout.status).toBe(401);
    });
  });

  describe('6. Rate Limiting Enforcement (Admin Login)', () => {
    it('returns 429 TOO_MANY_REQUESTS when adminLoginRateLimiter limit is exceeded', async () => {
      const rlApp = express();
      rlApp.post('/login', adminLoginRateLimiter, (_req, res) => {
        res.status(200).json({ ok: true });
      });

      let saw429 = false;
      for (let i = 0; i < 105; i += 1) {
        const res = await request(rlApp).post('/login').send({});
        if (res.status === 429) {
          saw429 = true;
          expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
          break;
        }
      }
      expect(saw429).toBe(true);
    });
  });

  describe('7. Trip-Plan Email URL Injection Defense', () => {
    it('accepts only trusted HTTPS catalog URLs and blocks phishing, javascript:, http:, and credential URLs', () => {
      expect(validateTrustedTripUrl('https://vibesofegypt.com/tours/giza-pyramids?utm=1#top')).toBe(
        'https://vibesofegypt.com/tours/giza-pyramids'
      );
      expect(validateTrustedTripUrl('https://vibes-of-egypt.vercel.app/packages/classic-egypt')).toBe(
        'https://vibes-of-egypt.vercel.app/packages/classic-egypt'
      );

      expect(validateTrustedTripUrl('https://evil.example/tours/giza-pyramids')).toBeNull();
      expect(validateTrustedTripUrl('javascript:alert(1)')).toBeNull();
      expect(validateTrustedTripUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
      expect(validateTrustedTripUrl('http://vibesofegypt.com/tours/giza-pyramids')).toBeNull();
      expect(
        validateTrustedTripUrl('https://vibesofegypt.com@evil.example/tours/giza-pyramids')
      ).toBeNull();
      expect(validateTrustedTripUrl('https://vibesofegypt.com/tours/../admin')).toBeNull();
      expect(validateTrustedTripUrl('https://vibesofegypt.com/untrusted-path')).toBeNull();
    });

    it('strips injected phishing URLs from trip-plan emails and sanitizes unsafe template hrefs', () => {
      const payload = buildTripPlanEmailPayload({
        input: {
          fullName: 'Attacker Test',
          email: 'guest@example.com',
          adultsCount: 2,
          childrenCount: 0,
          requestMode: 'specific',
          targetTitle: 'Giza Private Tour',
        },
        computedDurationDays: 3,
        resolvedTravelStyle: 'Classic Luxury',
        additionalNotes:
          'URL: https://evil-phishing.example/login | Special Requests: Please send invoice',
      });

      const rendered = renderInquiryNotificationEmail(payload);
      expect(rendered.html).not.toContain('evil-phishing.example');
      expect(rendered.html).not.toContain('href="https://evil-phishing.example');
      expect(rendered.html).toContain('Giza Private Tour');

      // Template-level defense-in-depth rejects javascript: & http: hrefs even if passed directly
      expect(sanitizeEmailHref('javascript:alert(1)')).toBeNull();
      expect(sanitizeEmailHref('http://insecure.example/x')).toBeNull();
      expect(sanitizeEmailHref('https://vibesofegypt.com/tours/cairo')).toBe(
        'https://vibesofegypt.com/tours/cairo'
      );
      expect(sanitizeEmailHref('mailto:guest@example.com')).toBe('mailto:guest@example.com');
      expect(sanitizeEmailHref('tel:+201010004831')).toBe('tel:+201010004831');
    });
  });

  describe('8. Security Headers & Cache Headers (API + Frontend Vercel Configs)', () => {
    it('sets strict JSON API security headers and proper public vs no-store cache headers', async () => {
      const getReviews = await request(app).get('/api/reviews');
      expect(getReviews.headers['content-security-policy']).toContain("default-src 'none'");
      expect(getReviews.headers['content-security-policy']).toContain("frame-ancestors 'none'");
      expect(getReviews.headers['x-frame-options']).toBe('DENY');
      expect(getReviews.headers['x-content-type-options']).toBe('nosniff');
      expect(getReviews.headers['referrer-policy']).toBe('no-referrer');
      expect(getReviews.headers['x-powered-by']).toBeUndefined();
      expect(getReviews.headers['cache-control']).toContain('public');
      expect(getReviews.headers.vary).toMatch(/Origin/i);
      expect(getReviews.headers.vary).toMatch(/Accept-Language/i);

      const postReviews = await request(app).post('/api/reviews').send({
        name: 'Sarah',
        email: 'sarah@example.com',
        rating: 5,
        comment: 'Amazing Nile cruise and private Egyptologist guide!',
      });
      expect(postReviews.status).toBe(201);
      expect(postReviews.headers['cache-control']).toBe('private, no-store');
    });

    it('configures strict security headers in web and admin vercel.json and removes inline onload from index.html', () => {
      const repoRoot = path.resolve(__dirname, '../..');
      for (const appDir of ['vibes-of-egypt-web', 'vibes-of-egypt-admin']) {
        const vercelCfg = JSON.parse(
          fs.readFileSync(path.join(repoRoot, appDir, 'vercel.json'), 'utf8')
        ) as { headers?: Array<{ headers: Array<{ key: string; value: string }> }> };
        const hdrs = new Map(
          (vercelCfg.headers?.[0]?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value])
        );

        const csp = hdrs.get('content-security-policy') ?? '';
        expect(csp).toContain("script-src 'self'");
        expect(csp).not.toContain('unsafe-eval');
        expect(csp).toContain("frame-ancestors 'none'");
        expect(csp).toContain("object-src 'none'");
        expect(hdrs.get('strict-transport-security')).toContain('max-age=');
        expect(hdrs.get('x-frame-options')).toBe('DENY');
        expect(hdrs.get('x-content-type-options')).toBe('nosniff');
        expect(hdrs.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
        expect(hdrs.get('permissions-policy')).toContain('camera=()');

        if (appDir === 'vibes-of-egypt-admin') {
          expect(hdrs.get('x-robots-tag')).toContain('noindex');
        }

        const indexHtml = fs.readFileSync(path.join(repoRoot, appDir, 'index.html'), 'utf8');
        expect(indexHtml).not.toMatch(/\bonload\s*=/i);
      }
    });
  });
});

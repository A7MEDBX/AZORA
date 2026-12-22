import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-min-32-chars-12345';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://mock.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'mock-service-role-key';

interface MockResponse {
  data: unknown;
  error: unknown;
}

let selectRows: unknown[] = [];
let insertedPayloads: Record<string, unknown>[] = [];

function makeReviewsBuilder() {
  let pendingInsert: Record<string, unknown> | null = null;
  const builder: Record<string, unknown> = {};
  const chainMethods = ['select', 'eq', 'order', 'limit'];

  for (const m of chainMethods) {
    builder[m] = vi.fn(() => builder);
  }

  builder.insert = vi.fn((payload: Record<string, unknown>) => {
    pendingInsert = payload;
    insertedPayloads.push(payload);
    return builder;
  });

  builder.single = vi.fn(async () => {
    if (pendingInsert) {
      const created = {
        id: 'rev-created-1',
        author_name: pendingInsert.author_name,
        author_email: pendingInsert.author_email,
        author_location: pendingInsert.author_location ?? null,
        author_avatar_url: null,
        title: pendingInsert.title ?? null,
        rating: pendingInsert.rating,
        review_date: pendingInsert.review_date,
        comment: pendingInsert.comment,
        entity_type: pendingInsert.entity_type ?? 'general',
        entity_slug: pendingInsert.entity_slug ?? null,
        entity_title: pendingInsert.entity_title ?? '',
        is_approved: pendingInsert.is_approved ?? true,
        is_featured: false,
        created_at: '2026-12-19T12:00:00.000Z',
      };
      return { data: created, error: null };
    }
    return { data: selectRows[0] ?? null, error: null };
  });

  builder.then = (resolve: (val: MockResponse) => void, reject?: (err: unknown) => void) => {
    return Promise.resolve({ data: selectRows, error: null }).then(resolve, reject);
  };

  return builder;
}

vi.mock('../src/config/supabase', () => ({
  getSupabaseClient: () => ({
    from: vi.fn(() => makeReviewsBuilder()),
  }),
}));

vi.mock('../src/middleware/rateLimiter', () => ({
  apiRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  submissionBurstLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  submissionRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  adminLoginRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next(),
  getNormalizedClientIp: () => '127.0.0.1',
}));

import app from '../src/app';
import { invalidateCatalogCache } from '../src/utils/catalogCache';

describe('Public Reviews API (/api/reviews)', () => {
  beforeEach(() => {
    invalidateCatalogCache();
    insertedPayloads = [];
    selectRows = [
      {
        id: 'rev-1',
        author_name: 'Claire Bennett',
        author_email: 'claire.private@example.com',
        author_location: 'London, UK',
        author_avatar_url: null,
        title: 'Unforgettable Nile Voyage',
        rating: 5,
        review_date: '2026-11-15',
        comment: 'Our Egyptologist guide and Dahabiya crew exceeded every expectation.',
        entity_type: 'cruise',
        entity_slug: 'dahabiya-cleopatra',
        entity_title: 'Dahabiya Cleopatra',
        is_approved: true,
        is_featured: true,
        created_at: '2026-11-15T10:00:00.000Z',
      },
      {
        id: 'rev-2',
        author_name: 'Marco Rossi',
        author_email: 'marco.secret@example.it',
        author_location: 'Milan, Italy',
        author_avatar_url: null,
        title: null,
        rating: 4,
        review_date: '2026-10-02',
        comment: 'Seamless private transfers and wonderful pacing across Cairo and Luxor.',
        entity_type: 'tour',
        entity_slug: 'giza-pyramids',
        entity_title: 'Giza Pyramids Private Day',
        is_approved: true,
        is_featured: false,
        created_at: '2026-10-02T09:00:00.000Z',
      },
    ];
  });

  it('GET /api/reviews returns approved reviews with aggregate meta and NEVER exposes email', async () => {
    const res = await request(app).get('/api/reviews');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.total).toBe(2);
    expect(res.body.meta).toEqual({
      averageRating: 4.5,
      totalCount: 2,
      ratingBreakdown: { 5: 1, 4: 1, 3: 0, 2: 0, 1: 0 },
    });

    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain('claire.private@example.com');
    expect(serialized).not.toContain('marco.secret@example.it');
    expect(serialized).not.toContain('author_email');
    expect(res.body.data[0].title).toBe('Unforgettable Nile Voyage');
  });

  it('POST /api/reviews creates an approved review (201), stores email in DB, and strips email from response', async () => {
    const res = await request(app).post('/api/reviews').send({
      name: 'Nadia Mansour',
      email: 'Nadia.Private@Example.com',
      rating: 5,
      title: 'Pure magic in Aswan',
      country: 'Dubai, UAE',
      tripName: '4-Night Luxury Nile Cruise',
      comment: 'Every detail from airport meet-and-assist to sunset felucca sailing was flawless.',
    });

    expect(res.status).toBe(201);
    expect(res.body.approved).toBe(true);
    expect(res.body.data.author).toBe('Nadia Mansour');
    expect(res.body.data.rating).toBe(5);
    expect(res.body.data.title).toBe('Pure magic in Aswan');
    expect(res.body.data.location).toBe('Dubai, UAE');
    expect(res.body.data.tourOrCruiseName).toBe('4-Night Luxury Nile Cruise');

    // Verify email was stored lowercased in Supabase
    expect(insertedPayloads).toHaveLength(1);
    expect(insertedPayloads[0].author_email).toBe('nadia.private@example.com');
    expect(insertedPayloads[0].is_approved).toBe(true);

    // Verify email is NEVER leaked in response
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain('nadia.private@example.com');
    expect(serialized).not.toContain('author_email');
  });

  it('POST /api/reviews rejects invalid email, invalid rating, and short comment with 400', async () => {
    const res = await request(app).post('/api/reviews').send({
      name: 'A',
      email: 'not-an-email',
      rating: 7,
      comment: 'Too short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(insertedPayloads).toHaveLength(0);
  });

  it('POST /api/reviews sanitizes XSS payloads in name, title, and comment', async () => {
    const res = await request(app).post('/api/reviews').send({
      name: '<b>Tariq</b> <script>alert(1)</script>',
      email: 'tariq@example.com',
      rating: 5,
      title: '<img src=x onerror=alert(1)>Great Trip',
      comment: '<script>evil()</script>Wonderful hospitality across Luxor and Aswan temples.',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.author).not.toContain('<script>');
    expect(res.body.data.title).not.toContain('<img');
    expect(res.body.data.text).not.toContain('<script>');
  });

  it('POST /api/reviews silently rejects bots when honeypot field is filled', async () => {
    const res = await request(app).post('/api/reviews').send({
      name: 'Spam Bot',
      email: 'bot@spam.example',
      rating: 5,
      comment: 'Buy cheap watches right now from our automated bot network!',
      website: 'https://spam-bot.invalid',
    });

    expect(res.status).toBe(201);
    expect(res.body.approved).toBe(false);
    expect(insertedPayloads).toHaveLength(0);
  });
});

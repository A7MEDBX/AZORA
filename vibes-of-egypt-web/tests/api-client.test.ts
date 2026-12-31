import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  apiGet,
  apiPost,
  clearApiCache,
  invalidateApiCacheByPrefix,
  USE_MOCK_DATA,
} from '../src/api/client';

describe('Public Web API Client (src/api/client.ts)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearApiCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to live API mode (VITE_USE_MOCK_DATA=false)', () => {
    expect(USE_MOCK_DATA).toBe(false);
  });

  it('apiGet fetches JSON, caches responses, and deduplicates simultaneous requests', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [{ id: '1', slug: 'cairo-giza' }] }),
    });

    const [first, second] = await Promise.all([
      apiGet<{ data: Array<{ slug: string }> }>('/destinations', { featured: true, category: 'all' }),
      apiGet<{ data: Array<{ slug: string }> }>('/destinations', { featured: true, category: 'all' }),
    ]);

    expect(first.data[0].slug).toBe('cairo-giza');
    expect(second.data[0].slug).toBe('cairo-giza');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Subsequent call within TTL is served from cache
    const cached = await apiGet<{ data: Array<{ slug: string }> }>('/destinations', { featured: true });
    expect(cached.data[0].slug).toBe('cairo-giza');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('apiPost normalizes 400 Zod field errors into ApiClientError.fieldErrors', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      headers: new Headers(),
      json: async () => ({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: {
            fieldErrors: {
              email: ['Invalid email address'],
              fullName: ['Name is too short'],
            },
          },
        },
      }),
    });

    await expect(apiPost('/inquiries', { email: 'bad' })).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 400,
      code: 'VALIDATION_ERROR',
      isRateLimited: false,
      fieldErrors: {
        email: 'Invalid email address',
        fullName: 'Name is too short',
      },
    });
  });

  it('apiPost normalizes 429 rate-limit responses with Retry-After hint', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 429,
      headers: new Headers({ 'Retry-After': '120' }),
      json: async () => ({}),
    });

    try {
      await apiPost('/inquiries', {});
      expect.fail('Expected 429 ApiClientError');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiClientError);
      const apiErr = err as ApiClientError;
      expect(apiErr.status).toBe(429);
      expect(apiErr.isRateLimited).toBe(true);
      expect(apiErr.message).toContain('2 minute(s)');
    }
  });

  it('normalizes network failures into status 0 NETWORK_ERROR', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(apiGet('/tours')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });
  });

  it('invalidateApiCacheByPrefix evicts matching sessionStorage entries without wiping unrelated prefixes', async () => {
    window.sessionStorage.clear();
    window.sessionStorage.setItem('voe_lang', 'en');

    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: 'rev-1', comment: 'Initial review' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: 'dest-1', slug: 'luxor' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: 'rev-2', comment: 'Fresh review after submit' }] }),
      });

    // Populate both memory cache and sessionStorage for /reviews and /destinations
    const initialReviews = await apiGet<{ data: Array<{ id: string }> }>('/reviews', { limit: 10 });
    const initialDest = await apiGet<{ data: Array<{ slug: string }> }>('/destinations', { lang: 'en' });
    expect(initialReviews.data[0].id).toBe('rev-1');
    expect(initialDest.data[0].slug).toBe('luxor');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const sessionKeysBefore = Object.keys(window.sessionStorage);
    expect(sessionKeysBefore.some((k) => k.includes('/reviews'))).toBe(true);
    expect(sessionKeysBefore.some((k) => k.includes('/destinations'))).toBe(true);

    // Invalidate /reviews prefix: must purge both in-memory AND sessionStorage for /reviews
    invalidateApiCacheByPrefix('/reviews');

    const sessionKeysAfter = Object.keys(window.sessionStorage);
    expect(sessionKeysAfter.some((k) => k.includes('/reviews'))).toBe(false);
    expect(sessionKeysAfter.some((k) => k.includes('/destinations'))).toBe(true);
    expect(window.sessionStorage.getItem('voe_lang')).toBe('en');

    // Next /reviews call must hit the network (NOT resurrect stale sessionStorage data)
    const refreshedReviews = await apiGet<{ data: Array<{ id: string }> }>('/reviews', { limit: 10 });
    expect(refreshedReviews.data[0].id).toBe('rev-2');
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Unrelated /destinations call remains cached without a new network request
    const stillCachedDest = await apiGet<{ data: Array<{ slug: string }> }>('/destinations', { lang: 'en' });
    expect(stillCachedDest.data[0].slug).toBe('luxor');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

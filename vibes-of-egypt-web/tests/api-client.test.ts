import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiPost, clearApiCache, USE_MOCK_DATA } from '../src/api/client';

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
});

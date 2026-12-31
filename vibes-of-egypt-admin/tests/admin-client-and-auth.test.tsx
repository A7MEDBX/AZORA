import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AdminApiError,
  adminClient,
  clearStoredAdminToken,
  invalidateAdminCache,
  setStoredAdminToken,
  setUnauthorizedHandler,
} from '../src/api/adminClient';
import { RequireAdmin } from '../src/components/RequireAdmin';

const mockUseAuth = vi.fn();

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('Admin API Client (src/api/adminClient.ts)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearStoredAdminToken();
    invalidateAdminCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('attaches Bearer token, caches GET requests, and invalidates cache on POST mutation', async () => {
    setStoredAdminToken('test-jwt-token');

    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: '1', name: 'Luxor' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { id: '2', name: 'Aswan' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: '1', name: 'Luxor' }, { id: '2', name: 'Aswan' }] }),
      });

    const first = await adminClient.get<{ data: Array<{ name: string }> }>('/destinations');
    const cached = await adminClient.get<{ data: Array<{ name: string }> }>('/destinations');

    expect(first.data).toHaveLength(1);
    expect(cached.data).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Check Bearer header
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-jwt-token');

    // Mutation invalidates cache
    await adminClient.post('/destinations', { name: 'Aswan' });
    const afterMutation = await adminClient.get<{ data: Array<{ name: string }> }>('/destinations');
    expect(afterMutation.data).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('sends FormData uploads with Authorization header and without forcing JSON Content-Type', async () => {
    setStoredAdminToken('upload-jwt');
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ data: { url: 'https://res.cloudinary.com/demo/img.jpg', path: 'vibes-of-egypt/tours/img.jpg' } }),
    });

    const formData = new FormData();
    formData.append('folder', 'tours');
    const res = await adminClient.upload<{ data: { url: string } }>('/uploads/image', formData, {
      folder: 'tours',
    });

    expect(res.data.url).toContain('cloudinary.com');
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer upload-jwt');
    expect(headers['Content-Type']).toBeUndefined();
  });

  it('normalizes 400 field errors, 401, 403, and 409 conflict errors into AdminApiError', async () => {
    setStoredAdminToken('test-jwt');
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: { fieldErrors: { slug: ['Slug must be kebab-case'] } },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: { code: 'UNAUTHORIZED', message: 'Invalid token' } }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({ error: { code: 'FORBIDDEN', message: 'Admin role required' } }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({
          error: { code: 'CONFLICT', message: 'Cannot delete: referenced by active tours' },
        }),
      });

    await expect(adminClient.post('/tours', {})).rejects.toMatchObject({
      status: 400,
      fieldErrors: { slug: 'Slug must be kebab-case' },
    });
    await expect(adminClient.get('/me', undefined, { bypassCache: true })).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    await expect(adminClient.get('/stats', undefined, { bypassCache: true })).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
    await expect(adminClient.delete('/destinations/1')).rejects.toBeInstanceOf(AdminApiError);
  });

  it('never persists PII or catalog responses in sessionStorage and bypasses caching on sensitive endpoints', async () => {
    setStoredAdminToken('test-jwt');
    window.sessionStorage.clear();

    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: 'inq-1', email: 'guest@example.com' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: 'inq-1', email: 'guest@example.com' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ id: 'dest-1', name: 'Cairo' }] }),
      });

    // Sensitive endpoint /inquiries must not be cached in memory or sessionStorage
    await adminClient.get('/inquiries');
    await adminClient.get('/inquiries');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Non-sensitive catalog endpoint uses memory cache only, zero sessionStorage entries
    await adminClient.get('/destinations');
    expect(window.sessionStorage.length).toBe(0);
  });

  it('invokes the global unauthorized handler on 401 for protected requests and posts to /auth/logout on logout()', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    setStoredAdminToken('expired-jwt');

    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: { code: 'UNAUTHORIZED', message: 'Token expired' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 204,
      });

    await expect(adminClient.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    await adminClient.logout();
    const [logoutUrl, logoutInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(logoutUrl).toContain('/admin/auth/logout');
    expect(logoutInit.method).toBe('POST');

    setUnauthorizedHandler(null);
  });
});

describe('RequireAdmin Route Guard', () => {
  it('redirects unauthenticated users to /login', () => {
    mockUseAuth.mockReturnValue({ adminUser: null, isLoading: false });

    render(
      <MemoryRouter initialEntries={['/tours']}>
        <Routes>
          <Route path="/login" element={<div>Admin Login Page</div>} />
          <Route
            path="/tours"
            element={
              <RequireAdmin>
                <div>Protected Tours</div>
              </RequireAdmin>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Tours')).not.toBeInTheDocument();
  });

  it('renders protected children when adminUser is authenticated', () => {
    mockUseAuth.mockReturnValue({
      adminUser: { id: '1', email: 'admin@vibesofegypt.com', role: 'admin' },
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={['/tours']}>
        <RequireAdmin>
          <div>Protected Tours</div>
        </RequireAdmin>
      </MemoryRouter>
    );

    expect(screen.getByText('Protected Tours')).toBeInTheDocument();
  });
});

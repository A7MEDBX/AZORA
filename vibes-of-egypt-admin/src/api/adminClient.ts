import type { AdminUser } from '@/types/admin';

export const ADMIN_TOKEN_STORAGE_KEY = 'voe_admin_jwt';

export interface AdminApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: {
      formErrors?: string[];
      fieldErrors?: Record<string, string[] | undefined>;
    };
  };
}

export class AdminApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api'
).replace(/\/+$/, '');

export function getStoredAdminToken(): string | null {
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string): void {
  window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
}

const ADMIN_CACHE_TTL_MS = 60_000;
const ADMIN_CACHE_STORAGE_PREFIX = 'voe_admin_cache:';
const adminGetCache = new Map<string, { data: unknown; timestamp: number }>();
const adminInFlight = new Map<string, Promise<unknown>>();

function readSessionCache<T>(key: string): { data: T; timestamp: number } | null {
  try {
    const raw = window.sessionStorage.getItem(ADMIN_CACHE_STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data?: T; timestamp?: number };
    if (typeof parsed.timestamp !== 'number' || Date.now() - parsed.timestamp >= ADMIN_CACHE_TTL_MS) {
      window.sessionStorage.removeItem(ADMIN_CACHE_STORAGE_PREFIX + key);
      return null;
    }
    return { data: parsed.data as T, timestamp: parsed.timestamp };
  } catch {
    return null;
  }
}

function writeSessionCache(key: string, data: unknown, timestamp: number): void {
  try {
    window.sessionStorage.setItem(
      ADMIN_CACHE_STORAGE_PREFIX + key,
      JSON.stringify({ data, timestamp })
    );
  } catch {
    // Ignore quota or privacy-mode storage errors
  }
}

function clearSessionCache(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(ADMIN_CACHE_STORAGE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function invalidateAdminCache(): void {
  adminGetCache.clear();
  adminInFlight.clear();
  clearSessionCache();
}

export function clearStoredAdminToken(): void {
  invalidateAdminCache();
  window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
}

function buildAdminUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined>
): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}/admin${normalized}`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function extractFieldErrors(payload?: AdminApiErrorPayload): Record<string, string> {
  const raw = payload?.error?.details?.fieldErrors;
  if (!raw || typeof raw !== 'object') return {};

  const out: Record<string, string> = {};
  for (const [field, messages] of Object.entries(raw)) {
    if (Array.isArray(messages) && messages.length > 0 && typeof messages[0] === 'string') {
      out[field] = messages[0];
    }
  }
  return out;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  if (!response.ok) {
    const errPayload = payload as AdminApiErrorPayload | undefined;
    const fieldErrors = extractFieldErrors(errPayload);
    const formErrors = errPayload?.error?.details?.formErrors;
    const firstFormError =
      Array.isArray(formErrors) && formErrors.length > 0 ? formErrors[0] : undefined;

    const message =
      firstFormError ||
      errPayload?.error?.message ||
      `Request failed (${response.status})`;

    throw new AdminApiError(
      message,
      response.status,
      errPayload?.error?.code || `HTTP_${response.status}`,
      fieldErrors
    );
  }

  return payload as T;
}

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  options?: {
    params?: Record<string, string | number | boolean | undefined>;
    body?: unknown;
    formData?: FormData;
    skipAuth?: boolean;
  }
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (!options?.skipAuth) {
    const token = getStoredAdminToken();
    if (!token) {
      throw new AdminApiError('No active session. Please sign in.', 401, 'UNAUTHORIZED');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let bodyInit: BodyInit | undefined;
  if (options?.formData) {
    bodyInit = options.formData;
  } else if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    bodyInit = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(buildAdminUrl(path, options?.params), {
      method,
      headers,
      body: bodyInit,
    });
  } catch {
    throw new AdminApiError(
      'Unable to connect to the backend API. Ensure vibes-of-egypt-api is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  return handleResponse<T>(response);
}

export const adminClient = {
  login: (email: string, password: string) => {
    invalidateAdminCache();
    return request<{ data: { token: string; user: AdminUser } }>('POST', '/auth/login', {
      body: { email, password },
      skipAuth: true,
    });
  },
  get: async <T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined>,
    options?: { bypassCache?: boolean }
  ): Promise<T> => {
    const cacheKey = buildAdminUrl(path, params);
    if (!options?.bypassCache) {
      const cached = adminGetCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < ADMIN_CACHE_TTL_MS) {
        return cached.data as T;
      }

      const sessionCached = readSessionCache<T>(cacheKey);
      if (sessionCached) {
        adminGetCache.set(cacheKey, sessionCached);
        return sessionCached.data;
      }

      const pending = adminInFlight.get(cacheKey);
      if (pending) {
        return pending as Promise<T>;
      }
    }

    const promise = request<T>('GET', path, { params }).then((res) => {
      const ts = Date.now();
      adminGetCache.set(cacheKey, { data: res, timestamp: ts });
      if (!options?.bypassCache) {
        writeSessionCache(cacheKey, res, ts);
      }
      return res;
    });

    if (!options?.bypassCache) {
      adminInFlight.set(cacheKey, promise);
    }
    try {
      return await promise;
    } finally {
      if (!options?.bypassCache) {
        adminInFlight.delete(cacheKey);
      }
    }
  },
  post: async <T>(path: string, body: unknown): Promise<T> => {
    const res = await request<T>('POST', path, { body });
    invalidateAdminCache();
    return res;
  },
  patch: async <T>(path: string, body: unknown): Promise<T> => {
    const res = await request<T>('PATCH', path, { body });
    invalidateAdminCache();
    return res;
  },
  delete: async <T = void>(path: string, body?: unknown): Promise<T> => {
    const res = await request<T>('DELETE', path, { body });
    invalidateAdminCache();
    return res;
  },
  upload: async <T>(
    path: string,
    formData: FormData,
    params?: Record<string, string>
  ): Promise<T> => {
    const res = await request<T>('POST', path, { formData, params });
    invalidateAdminCache();
    return res;
  },
};

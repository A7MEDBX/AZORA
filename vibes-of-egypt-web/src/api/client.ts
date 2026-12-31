export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: {
      formErrors?: string[];
      fieldErrors?: Record<string, string[] | undefined>;
    };
  };
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors: Record<string, string>;
  public readonly isRateLimited: boolean;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.isRateLimited = status === 429 || code === 'TOO_MANY_REQUESTS';
  }
}

function resolveDefaultApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    if (
      host === '127.0.0.1' ||
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)
    ) {
      return `http://${host}:4000/api`;
    }
  }
  return 'http://localhost:4000/api';
}

export const API_BASE_URL = resolveDefaultApiBaseUrl();

export const USE_MOCK_DATA =
  String(import.meta.env.VITE_USE_MOCK_DATA || 'false').toLowerCase() === 'true';

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined>
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '' && value !== 'all') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function extractFieldErrors(payload?: ApiErrorPayload): Record<string, string> {
  const rawFields = payload?.error?.details?.fieldErrors;
  if (!rawFields || typeof rawFields !== 'object') {
    return {};
  }

  const mapped: Record<string, string> = {};
  for (const [field, messages] of Object.entries(rawFields)) {
    if (Array.isArray(messages) && messages.length > 0 && typeof messages[0] === 'string') {
      mapped[field] = messages[0];
    }
  }
  return mapped;
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  let payload: ApiErrorPayload | undefined;
  try {
    payload = (await response.json()) as ApiErrorPayload;
  } catch {
    payload = undefined;
  }

  const code = payload?.error?.code || `HTTP_${response.status}`;
  const fieldErrors = extractFieldErrors(payload);

  if (response.status === 429) {
    const retryAfterHeader =
      response.headers.get('Retry-After') || response.headers.get('RateLimit-Reset');
    const retrySeconds = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : Number.NaN;
    const waitHint =
      !Number.isNaN(retrySeconds) && retrySeconds > 0
        ? retrySeconds >= 60
          ? ` Please try again in about ${Math.ceil(retrySeconds / 60)} minute(s).`
          : ` Please try again in ${retrySeconds} second(s).`
        : '';

    return new ApiClientError(
      payload?.error?.message ||
        `Too many requests.${waitHint || ' Please wait a few minutes before trying again.'}`,
      429,
      'TOO_MANY_REQUESTS',
      fieldErrors
    );
  }

  const formErrors = payload?.error?.details?.formErrors;
  const firstFormError =
    Array.isArray(formErrors) && formErrors.length > 0 ? formErrors[0] : undefined;

  const message =
    firstFormError ||
    payload?.error?.message ||
    `Request failed with status ${response.status}`;

  return new ApiClientError(message, response.status, code, fieldErrors);
}

const FRESH_TTL_MS = 60_000;
const STALE_TTL_MS = 300_000;
const SESSION_CACHE_PREFIX = 'voe_api_cache:';
const getCache = new Map<string, { data: unknown; timestamp: number }>();
const inFlightGet = new Map<string, Promise<unknown>>();

function readSessionCache(url: string): { data: unknown; timestamp: number } | undefined {
  if (typeof window === 'undefined' || !window.sessionStorage) return undefined;
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${url}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { data: unknown; timestamp: number };
    if (parsed && typeof parsed.timestamp === 'number') {
      return parsed;
    }
  } catch {
    // Ignore corrupt or restricted sessionStorage
  }
  return undefined;
}

function writeSessionCache(url: string, entry: { data: unknown; timestamp: number }): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${url}`, JSON.stringify(entry));
  } catch {
    // Ignore quota exceeded or restricted storage
  }
}

async function fetchJsonGet<T>(url: string): Promise<T> {
  const existing = inFlightGet.get(url);
  if (existing) {
    return existing as Promise<T>;
  }

  const req = (async () => {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
    } catch {
      throw new ApiClientError(
        'Unable to reach the server. Please check your internet connection and try again.',
        0,
        'NETWORK_ERROR'
      );
    }

    if (!response.ok) {
      throw await parseErrorResponse(response);
    }

    const parsed = (await response.json()) as T;
    const entry = { data: parsed, timestamp: Date.now() };
    getCache.set(url, entry);
    writeSessionCache(url, entry);
    return parsed;
  })();

  inFlightGet.set(url, req);
  try {
    return await req;
  } finally {
    inFlightGet.delete(url);
  }
}

export function clearApiCache(): void {
  getCache.clear();
  inFlightGet.clear();
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i += 1) {
        const key = window.sessionStorage.key(i);
        if (key && key.startsWith(SESSION_CACHE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }
}

export const clearApiGetCache = clearApiCache;

export function invalidateApiCacheByPrefix(pathPrefix: string): void {
  const normalized = pathPrefix.startsWith('/') ? pathPrefix : `/${pathPrefix}`;
  const fullPrefix = `${API_BASE_URL}${normalized}`;
  for (const key of Array.from(getCache.keys())) {
    if (key.startsWith(fullPrefix)) {
      getCache.delete(key);
    }
  }
  for (const key of Array.from(inFlightGet.keys())) {
    if (key.startsWith(fullPrefix)) {
      inFlightGet.delete(key);
    }
  }
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const sessionPrefix = `${SESSION_CACHE_PREFIX}${fullPrefix}`;
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i += 1) {
        const key = window.sessionStorage.key(i);
        if (key && key.startsWith(sessionPrefix)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Ignore storage access errors
    }
  }
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>
): Promise<T> {
  const url = buildUrl(path, params);
  let cached = getCache.get(url);
  if (!cached) {
    const fromSession = readSessionCache(url);
    if (fromSession) {
      cached = fromSession;
      getCache.set(url, fromSession);
    }
  }
  const now = Date.now();

  if (cached) {
    const age = now - cached.timestamp;
    if (age < FRESH_TTL_MS) {
      return cached.data as T;
    }
    if (age < STALE_TTL_MS) {
      void fetchJsonGet<T>(url).catch(() => undefined);
      return cached.data as T;
    }
  }

  return fetchJsonGet<T>(url);
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError(
      'Unable to connect to the concierge server. Please check your network and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as T;
}

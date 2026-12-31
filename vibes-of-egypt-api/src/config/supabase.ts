import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

export interface ResilientFetchOptions {
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  fetchImpl?: typeof fetch;
}

export const DEFAULT_SUPABASE_TIMEOUT_MS = 10_000;
const DEFAULT_SUPABASE_MAX_RETRIES = 2;
const DEFAULT_SUPABASE_BASE_DELAY_MS = 150;
const RETRYABLE_HTTP_STATUSES = new Set([429, 502, 503, 504]);

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref?.();
  });
}

function resolveRequestMethod(input: RequestInfo | URL, init?: RequestInit): string {
  if (init?.method) return init.method.toUpperCase();
  if (typeof Request !== 'undefined' && input instanceof Request && input.method) {
    return input.method.toUpperCase();
  }
  return 'GET';
}

/**
 * Resilient fetch wrapper for Supabase PostgREST / Auth HTTP calls:
 * - Enforces a strict per-attempt request timeout (default 10s) so upstream hangs fail fast.
 * - Retries transient network errors and 429/502/503/504 responses with exponential backoff
 *   + jitter STRICTLY for idempotent GET and HEAD requests.
 * - Never retries POST, PATCH, PUT, or DELETE (including RPCs) to eliminate duplicate writes.
 */
export function createResilientSupabaseFetch(options: ResilientFetchOptions = {}): typeof fetch {
  const timeoutMs = options.timeoutMs ?? DEFAULT_SUPABASE_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? DEFAULT_SUPABASE_MAX_RETRIES;
  const baseDelayMs = options.baseDelayMs ?? DEFAULT_SUPABASE_BASE_DELAY_MS;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  return async function resilientSupabaseFetch(
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> {
    const method = resolveRequestMethod(input, init);
    const isIdempotent = method === 'GET' || method === 'HEAD';
    const maxAttempts = isIdempotent ? maxRetries + 1 : 1;

    let lastError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const controller = new AbortController();
      let timedOut = false;

      const onUpstreamAbort = () => {
        controller.abort(init?.signal?.reason);
      };

      if (init?.signal) {
        if (init.signal.aborted) {
          controller.abort(init.signal.reason);
        } else {
          init.signal.addEventListener('abort', onUpstreamAbort, { once: true });
        }
      }

      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort(new Error(`Supabase request timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      timer.unref?.();

      try {
        const response = await fetchImpl(input, {
          ...init,
          signal: controller.signal,
        });

        if (
          isIdempotent &&
          RETRYABLE_HTTP_STATUSES.has(response.status) &&
          attempt < maxAttempts - 1
        ) {
          // Cancel body stream before retrying so sockets are released cleanly
          void response.body?.cancel().catch(() => undefined);
          const backoffMs = Math.round(
            baseDelayMs * Math.pow(2, attempt) * (0.75 + Math.random() * 0.5)
          );
          await delay(backoffMs);
          continue;
        }

        return response;
      } catch (err) {
        const normalizedError = timedOut
          ? new Error(`Supabase request timed out after ${timeoutMs}ms`)
          : err;
        lastError = normalizedError;

        const callerAborted = Boolean(init?.signal?.aborted) && !timedOut;
        if (!isIdempotent || callerAborted || attempt >= maxAttempts - 1) {
          throw normalizedError;
        }

        const backoffMs = Math.round(
          baseDelayMs * Math.pow(2, attempt) * (0.75 + Math.random() * 0.5)
        );
        await delay(backoffMs);
      } finally {
        clearTimeout(timer);
        if (init?.signal) {
          init.signal.removeEventListener('abort', onUpstreamAbort);
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error('Supabase request failed');
  };
}

let supabaseClient: SupabaseClient | null = null;

if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
  supabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      fetch: createResilientSupabaseFetch(),
    },
  });
}

/**
 * Returns the initialized Supabase service-role client.
 * Throws a descriptive error if SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.
 */
export function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    throw new Error(
      'Supabase client is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file.'
    );
  }
  return supabaseClient;
}

export const supabase = supabaseClient;

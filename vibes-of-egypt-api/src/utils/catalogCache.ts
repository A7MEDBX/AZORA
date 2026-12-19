/**
 * Lightweight in-memory Stale-While-Revalidate (SWR) TTL cache with in-flight
 * request coalescing for public catalog reads. Automatically invalidated on
 * any successful Admin mutation (POST/PUT/PATCH/DELETE on /api/admin/*).
 */

interface CacheEntry<T> {
  value: T;
  freshUntil: number;
  staleUntil: number;
}

const DEFAULT_FRESH_TTL_MS = 300_000; // 5 minutes
const DEFAULT_STALE_TTL_MS = 1_800_000; // 30 minutes
const MAX_CACHE_ENTRIES = 250;

const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
let cacheGeneration = 0;

function writeEntry<T>(key: string, value: T, freshTtlMs: number, staleTtlMs: number): void {
  if (store.size >= MAX_CACHE_ENTRIES && !store.has(key)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }
  const now = Date.now();
  store.set(key, {
    value,
    freshUntil: now + freshTtlMs,
    staleUntil: now + Math.max(freshTtlMs, staleTtlMs),
  });
}

export async function cachedCatalogQuery<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs = DEFAULT_FRESH_TTL_MS,
  staleTtlMs = DEFAULT_STALE_TTL_MS
): Promise<T> {
  const now = Date.now();
  const existing = store.get(key) as CacheEntry<T> | undefined;

  if (existing && now < existing.freshUntil) {
    return existing.value;
  }

  // SWR: return stale entry immediately while refreshing in the background
  if (existing && now < existing.staleUntil) {
    if (!inflight.has(key)) {
      const genAtStart = cacheGeneration;
      const refresh = loader()
        .then((result) => {
          if (cacheGeneration === genAtStart) {
            writeEntry(key, result, ttlMs, staleTtlMs);
          }
          return result;
        })
        .catch(() => existing.value)
        .finally(() => {
          inflight.delete(key);
        });
      inflight.set(key, refresh);
    }
    return existing.value;
  }

  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) {
    return pending;
  }

  const genAtStart = cacheGeneration;
  const promise = loader()
    .then((result) => {
      // Only cache if an admin mutation did not invalidate while this query was in flight
      if (cacheGeneration === genAtStart) {
        writeEntry(key, result, ttlMs, staleTtlMs);
      }
      return result;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function peekCachedCatalogQuery<T>(key: string): T | undefined {
  const existing = store.get(key) as CacheEntry<T> | undefined;
  if (!existing) return undefined;
  if (Date.now() < existing.staleUntil) {
    return existing.value;
  }
  return undefined;
}

export function invalidateCatalogCache(): void {
  cacheGeneration += 1;
  store.clear();
  inflight.clear();
}

export function getCatalogCacheStats(): { entries: number; generation: number } {
  return { entries: store.size, generation: cacheGeneration };
}

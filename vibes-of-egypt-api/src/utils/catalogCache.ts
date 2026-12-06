/**
 * Lightweight in-memory TTL cache with in-flight request coalescing
 * for public catalog reads. Automatically invalidated on any successful
 * Admin mutation (POST/PUT/PATCH/DELETE on /api/admin/*).
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 60_000; // 60 seconds
const MAX_CACHE_ENTRIES = 250;

const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
let cacheGeneration = 0;

export async function cachedCatalogQuery<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS
): Promise<T> {
  const now = Date.now();
  const existing = store.get(key) as CacheEntry<T> | undefined;
  if (existing && existing.expiresAt > now) {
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
        if (store.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = store.keys().next().value;
          if (oldestKey !== undefined) {
            store.delete(oldestKey);
          }
        }
        store.set(key, { value: result, expiresAt: Date.now() + ttlMs });
      }
      return result;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function invalidateCatalogCache(): void {
  cacheGeneration += 1;
  store.clear();
  inflight.clear();
}

export function getCatalogCacheStats(): { entries: number; generation: number } {
  return { entries: store.size, generation: cacheGeneration };
}

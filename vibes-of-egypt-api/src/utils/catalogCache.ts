/**
 * Lightweight in-memory Stale-While-Revalidate (SWR) LRU TTL cache with
 * in-flight request coalescing and scoped prefix invalidation.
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
const inflight = new Map<string, { promise: Promise<unknown>; generation: number }>();
const keyInvalidationGen = new Map<string, number>();
let generationCounter = 0;
let globalResetGeneration = 0;

function getEffectiveGeneration(key: string): number {
  let gen = globalResetGeneration;
  for (const [prefix, prefixGen] of keyInvalidationGen.entries()) {
    if (key.startsWith(prefix) && prefixGen > gen) {
      gen = prefixGen;
    }
  }
  return gen;
}

function touchLru(key: string, entry: CacheEntry<unknown>): void {
  store.delete(key);
  store.set(key, entry);
}

function writeEntry<T>(key: string, value: T, freshTtlMs: number, staleTtlMs: number): void {
  if (store.has(key)) {
    store.delete(key);
  } else if (store.size >= MAX_CACHE_ENTRIES) {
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
    touchLru(key, existing);
    return existing.value;
  }

  // SWR: return stale entry immediately while refreshing in the background
  if (existing && now < existing.staleUntil) {
    touchLru(key, existing);
    const activeGen = getEffectiveGeneration(key);
    const pending = inflight.get(key);
    if (!pending || pending.generation < activeGen) {
      const genAtStart = activeGen;
      const refresh = loader()
        .then((result) => {
          if (getEffectiveGeneration(key) === genAtStart) {
            writeEntry(key, result, ttlMs, staleTtlMs);
          }
          return result;
        })
        .catch(() => existing.value)
        .finally(() => {
          if (inflight.get(key)?.promise === refresh) {
            inflight.delete(key);
          }
        });
      inflight.set(key, { promise: refresh, generation: genAtStart });
    }
    return existing.value;
  }

  const activeGen = getEffectiveGeneration(key);
  const pending = inflight.get(key);
  if (pending && pending.generation === activeGen) {
    return pending.promise as Promise<T>;
  }

  const genAtStart = activeGen;
  const promise = loader()
    .then((result) => {
      // Only cache if this key/prefix was not invalidated while the query was in flight
      if (getEffectiveGeneration(key) === genAtStart) {
        writeEntry(key, result, ttlMs, staleTtlMs);
      }
      return result;
    })
    .finally(() => {
      if (inflight.get(key)?.promise === promise) {
        inflight.delete(key);
      }
    });

  inflight.set(key, { promise, generation: genAtStart });
  return promise;
}

export function peekCachedCatalogQuery<T>(key: string): T | undefined {
  const existing = store.get(key) as CacheEntry<T> | undefined;
  if (!existing) return undefined;
  if (Date.now() < existing.staleUntil) {
    touchLru(key, existing);
    return existing.value;
  }
  return undefined;
}

/**
 * Invalidates only cache entries matching one of the supplied key prefixes,
 * avoiding full catalog cache wipes and preventing stampedes on unrelated keys.
 */
export function invalidateCatalogCacheByPrefix(...prefixes: string[]): void {
  const cleanPrefixes = prefixes.map((p) => p.trim()).filter(Boolean);
  if (cleanPrefixes.length === 0) return;

  generationCounter += 1;
  const nextGen = generationCounter;

  for (const prefix of cleanPrefixes) {
    keyInvalidationGen.set(prefix, nextGen);
    for (const key of Array.from(store.keys())) {
      if (key.startsWith(prefix)) {
        store.delete(key);
      }
    }
  }

  // Keep prefix generation map bounded
  if (keyInvalidationGen.size > 100) {
    const oldestPrefix = keyInvalidationGen.keys().next().value;
    if (oldestPrefix !== undefined) {
      keyInvalidationGen.delete(oldestPrefix);
    }
  }
}

export function invalidateCatalogCache(): void {
  generationCounter += 1;
  globalResetGeneration = generationCounter;
  store.clear();
  keyInvalidationGen.clear();
  // Note: Do NOT clear `inflight` aggressively; generation gating prevents stale
  // writes while letting already-running identical loads finish without stampeding DB.
}

export function getCatalogCacheStats(): { entries: number; generation: number } {
  return { entries: store.size, generation: generationCounter };
}

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cachedCatalogQuery, invalidateCatalogCache } from '../src/utils/catalogCache';
import { slimTranslationsForLang } from '../src/utils/localizePayload';

describe('slimTranslationsForLang (src/utils/localizePayload.ts)', () => {
  const sampleTour = {
    id: 'tour-1',
    title: 'Giza Pyramids Tour',
    translations: {
      ar: { title: 'جولة أهرامات الجيزة' },
      de: { title: 'Gizeh-Pyramiden-Tour' },
      fr: { title: 'Visite des pyramides de Gizeh' },
    },
    destination: {
      id: 'dest-1',
      name: 'Cairo',
      translations: {
        ar: { name: 'القاهرة' },
        de: { name: 'Kairo' },
        fr: { name: 'Le Caire' },
      },
    },
    itinerary: [
      {
        day: 1,
        title: 'Arrival',
        translations: {
          ar: { title: 'الوصول' },
          de: { title: 'Ankunft' },
        },
      },
    ],
  };

  it('strips all non-English translations for lang="en" without mutating source', () => {
    const slimmed = slimTranslationsForLang(sampleTour, 'en');
    expect(slimmed.translations).toEqual({});
    expect(slimmed.destination.translations).toEqual({});
    expect(slimmed.itinerary[0].translations).toEqual({});

    // Original object remains intact
    expect(sampleTour.translations.de?.title).toBe('Gizeh-Pyramiden-Tour');
    expect(sampleTour.destination.translations.ar?.name).toBe('القاهرة');
    expect(sampleTour.itinerary[0].translations.de?.title).toBe('Ankunft');
  });

  it('keeps only the requested language for non-English requests', () => {
    const slimmed = slimTranslationsForLang(sampleTour, 'de');
    expect(slimmed.translations).toEqual({ de: { title: 'Gizeh-Pyramiden-Tour' } });
    expect(slimmed.destination.translations).toEqual({ de: { name: 'Kairo' } });
    expect(slimmed.itinerary[0].translations).toEqual({ de: { title: 'Ankunft' } });
  });

  it('returns empty translations when the requested language is absent', () => {
    const slimmed = slimTranslationsForLang(sampleTour, 'ja');
    expect(slimmed.translations).toEqual({});
    expect(slimmed.destination.translations).toEqual({});
    expect(slimmed.itinerary[0].translations).toEqual({});
  });
});

describe('catalogCache SWR behavior (src/utils/catalogCache.ts)', () => {
  beforeEach(() => {
    invalidateCatalogCache();
    vi.useRealTimers();
  });

  it('serves stale entry immediately within SWR window and refreshes in background', async () => {
    vi.useFakeTimers();
    let callCount = 0;
    const loader = vi.fn(async () => {
      callCount += 1;
      return { version: callCount };
    });

    // Initial miss
    const first = await cachedCatalogQuery('k1', loader, 1000, 10_000);
    expect(first).toEqual({ version: 1 });
    expect(loader).toHaveBeenCalledTimes(1);

    // Advance past fresh TTL (1s) but inside stale TTL (10s)
    vi.advanceTimersByTime(1500);
    const staleHit = await cachedCatalogQuery('k1', loader, 1000, 10_000);
    expect(staleHit).toEqual({ version: 1 });
    expect(loader).toHaveBeenCalledTimes(2);

    // Allow background promise to settle
    await Promise.resolve();
    await Promise.resolve();
    const refreshed = await cachedCatalogQuery('k1', loader, 1000, 10_000);
    expect(refreshed).toEqual({ version: 2 });
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('invalidates cleanly so next read fetches fresh data', async () => {
    let callCount = 0;
    const loader = vi.fn(async () => ({ version: ++callCount }));

    expect(await cachedCatalogQuery('k2', loader, 60_000, 120_000)).toEqual({ version: 1 });
    invalidateCatalogCache();
    expect(await cachedCatalogQuery('k2', loader, 60_000, 120_000)).toEqual({ version: 2 });
    expect(loader).toHaveBeenCalledTimes(2);
  });
});

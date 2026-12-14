import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SUPPORTED_LANGUAGES,
  resolveRequestedLanguage,
} from '../src/config/languages';
import type { TranslationsMap } from '../src/types/database';

// In-memory Supabase mock for persistence & read-time caching tests
const mockDb = new Map<string, Map<string, Record<string, unknown>>>();

function seedTable(table: string, rows: Array<Record<string, unknown>>) {
  const map = new Map<string, Record<string, unknown>>();
  for (const r of rows) {
    map.set(String(r.id), JSON.parse(JSON.stringify(r)));
  }
  mockDb.set(table, map);
}

vi.mock('../src/config/supabase', () => ({
  getSupabaseClient: () => ({
    from: (table: string) => ({
      select: () => ({
        eq: (_col: string, id: string) => ({
          maybeSingle: async () => {
            const row = mockDb.get(table)?.get(id) ?? null;
            return { data: row ? JSON.parse(JSON.stringify(row)) : null, error: null };
          },
        }),
      }),
      update: (payload: Record<string, unknown>) => ({
        eq: async (_col: string, id: string) => {
          const tableMap = mockDb.get(table);
          const existing = tableMap?.get(id);
          if (existing) {
            tableMap?.set(id, { ...existing, ...JSON.parse(JSON.stringify(payload)) });
          }
          return { error: null };
        },
      }),
    }),
  }),
}));

import {
  clearTranslationMemoryCache,
  ensureRowsTranslatedForLang,
  setTranslationProviderForTesting,
  translateCatalogRecord,
  translateTexts,
  type TranslationProvider,
} from '../src/services/translation.service';

describe('Dynamic Multi-Language Translation Engine (translation.service.ts)', () => {
  beforeEach(() => {
    mockDb.clear();
    clearTranslationMemoryCache();
  });

  afterEach(() => {
    setTranslationProviderForTesting(null);
    vi.restoreAllMocks();
  });

  it('resolves supported languages from ?lang= query param and Accept-Language header', () => {
    expect(SUPPORTED_LANGUAGES).toEqual(['en', 'ar', 'de', 'fr', 'es', 'ja', 'ru']);
    expect(resolveRequestedLanguage('de')).toBe('de');
    expect(resolveRequestedLanguage('DE-at')).toBe('de');
    expect(resolveRequestedLanguage(undefined, 'fr-FR,fr;q=0.9,en;q=0.8')).toBe('fr');
    expect(resolveRequestedLanguage(undefined, 'ar-EG,en;q=0.7')).toBe('ar');
    expect(resolveRequestedLanguage('xx', 'zz')).toBe('en');
  });

  it('batches, deduplicates, protects placeholders, and caches repeated text translations', async () => {
    const translateBatch = vi.fn(
      async (texts: string[], _src: string, tgt: string) =>
        texts.map((t) => `[${tgt}] ${t}`)
    );
    const provider: TranslationProvider = { name: 'mock-provider', translateBatch };
    setTranslationProviderForTesting(provider);

    const first = await translateTexts(
      [
        'Pyramids of Giza',
        'Pyramids of Giza',
        'Contact concierge@vibesofegypt.com for {{guestName}}',
      ],
      'en',
      'de'
    );

    expect(translateBatch).toHaveBeenCalledTimes(1);
    // Duplicate string should only be sent once
    expect(translateBatch.mock.calls[0][0]).toHaveLength(2);
    expect(first[0]).toBe('[de] Pyramids of Giza');
    expect(first[1]).toBe('[de] Pyramids of Giza');
    expect(first[2]).toContain('concierge@vibesofegypt.com');
    expect(first[2]).toContain('{{guestName}}');

    // Second call for identical strings hits in-memory cache (0 provider calls)
    const second = await translateTexts(['Pyramids of Giza'], 'en', 'de');
    expect(second).toEqual(['[de] Pyramids of Giza']);
    expect(translateBatch).toHaveBeenCalledTimes(1);
  });

  it('deep-merges auto-translated fields without overwriting existing manual translations', async () => {
    const provider: TranslationProvider = {
      name: 'mock-provider',
      translateBatch: vi.fn(async (texts: string[], _src: string, tgt: string) =>
        texts.map((t) => `[${tgt}] ${t}`)
      ),
    };
    setTranslationProviderForTesting(provider);

    const record = {
      id: 'tour-1',
      title: 'Giza Pyramids Private Tour',
      overview: 'Explore the Great Pyramids with a private Egyptologist.',
      description: 'Full-day private tour across the Giza Plateau.',
      category: 'Historical & Cultural',
      duration: 'Full Day (8 Hours)',
      highlights: ['Great Pyramid', 'Great Sphinx'],
      included: ['Private Egyptologist', 'Air-conditioned vehicle'],
      excluded: ['Personal expenses'],
      translations: {
        de: {
          title: 'Handgefertigte Gizeh-Privattour', // Existing manual German title!
        },
        ar: {
          title: 'جولة أهرامات الجيزة الخاصة', // Existing manual Arabic title!
        },
      } as TranslationsMap,
    };

    const result = await translateCatalogRecord('tours', record, ['de', 'ar', 'fr']);
    expect(result.changed).toBe(true);
    // Manual German & Arabic titles MUST be preserved untouched
    expect(result.translations.de?.title).toBe('Handgefertigte Gizeh-Privattour');
    expect(result.translations.ar?.title).toBe('جولة أهرامات الجيزة الخاصة');
    // Missing German, Arabic, and French fields MUST be auto-filled
    expect(result.translations.de?.overview).toBe(
      '[de] Explore the Great Pyramids with a private Egyptologist.'
    );
    expect(result.translations.de?.highlights).toEqual(['[de] Great Pyramid', '[de] Great Sphinx']);
    expect(result.translations.fr?.title).toBe('[fr] Giza Pyramids Private Tour');
    expect(result.translations.fr?.included).toEqual([
      '[fr] Private Egyptologist',
      '[fr] Air-conditioned vehicle',
    ]);
  });

  it('read-time lazy translation translates once, persists to DB, and makes 0 provider calls on second call', async () => {
    const translateBatch = vi.fn(
      async (texts: string[], _src: string, tgt: string) =>
        texts.map((t) => `[${tgt}] ${t}`)
    );
    setTranslationProviderForTesting({ name: 'mock-provider', translateBatch });

    const row = {
      id: 'dest-1',
      name: 'Luxor',
      tagline: 'The World’s Greatest Open-Air Museum',
      description: 'Home to Karnak and the Valley of the Kings.',
      category: 'Ancient Wonders',
      highlights: ['Karnak Temple', 'Valley of the Kings'],
      translations: {} as TranslationsMap,
    };
    seedTable('destinations', [row]);

    // First read in German -> translates & persists to Supabase
    await ensureRowsTranslatedForLang('destinations', [row], 'de');
    expect(translateBatch).toHaveBeenCalledTimes(1);
    expect(row.translations.de?.tagline).toBe('[de] The World’s Greatest Open-Air Museum');

    // Persisted in DB
    const stored = mockDb.get('destinations')?.get('dest-1');
    expect((stored?.translations as TranslationsMap)?.de?.name).toBe('[de] Luxor');

    // Second read in German using the persisted row -> 0 provider calls!
    const callsBefore = translateBatch.mock.calls.length;
    await ensureRowsTranslatedForLang('destinations', [row], 'de');
    expect(translateBatch.mock.calls.length).toBe(callsBefore);
  });

  it('degrades gracefully without throwing when the translation provider fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setTranslationProviderForTesting({
      name: 'failing-provider',
      translateBatch: vi.fn(async () => {
        throw new Error('429 Too Many Requests');
      }),
    });

    const row = {
      id: 'exp-1',
      title: 'Luxor Sunrise Balloon',
      location: 'Luxor',
      category: 'Aerial Adventure',
      duration: '3 Hours',
      description: 'Float silently above the Nile at dawn.',
      highlights: ['Sunrise over Thebes'],
      translations: {} as TranslationsMap,
    };
    seedTable('experiences', [row]);

    const res = await ensureRowsTranslatedForLang('experiences', [row], 'fr');
    expect(res).toHaveLength(1);
    expect(res[0].title).toBe('Luxor Sunrise Balloon');
    expect(warnSpy).toHaveBeenCalled();
  });
});

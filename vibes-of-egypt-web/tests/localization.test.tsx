import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPPORTED_LANGUAGES } from '../src/config/languages';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import enDict from '../src/data/locales/en.json';
import arDict from '../src/data/locales/ar.json';
import deDict from '../src/data/locales/de.json';
import frDict from '../src/data/locales/fr.json';
import esDict from '../src/data/locales/es.json';
import jaDict from '../src/data/locales/ja.json';
import ruDict from '../src/data/locales/ru.json';
import { clearApiCache } from '../src/api/client';
import { fetchPackages, fetchTours } from '../src/services/catalogService';
import {
  formatLocalizedDate,
  getLocalizedList,
  getLocalizedTransField,
  getLocalizedTransList,
  getLocalizedValue,
} from '../src/utils/localize';

describe('Static UI i18n Dictionary Parity (src/data/locales/*.json)', () => {
  const dicts: Record<string, Record<string, string>> = {
    en: enDict,
    ar: arDict,
    de: deDict,
    fr: frDict,
    es: esDict,
    ja: jaDict,
    ru: ruDict,
  };
  const enKeys = Object.keys(dicts.en).sort();

  it('has 100% identical key parity and zero empty values for EVERY supported language', () => {
    expect(enKeys.length).toBeGreaterThan(200);

    for (const lang of SUPPORTED_LANGUAGES) {
      const dict = dicts[lang];
      expect(dict, `Missing dictionary for language "${lang}"`).toBeDefined();

      const langKeys = Object.keys(dict).sort();
      expect(langKeys, `Key mismatch for language "${lang}"`).toEqual(enKeys);

      const emptyKeys = langKeys.filter(
        (key) => typeof dict[key] !== 'string' || dict[key].trim().length === 0
      );
      expect(emptyKeys, `Empty values in language "${lang}"`).toEqual([]);
    }
  });
});

describe('Localization Helpers (src/utils/localize.ts)', () => {
  const sampleRecord = {
    title: 'Pyramids of Giza Private Tour',
    overview: 'Explore the Great Pyramids with a private Egyptologist.',
    highlights: ['Giza Plateau', 'Great Sphinx'],
    translations: {
      ar: {
        title: 'جولة أهرامات الجيزة الخاصة',
        overview: '   ', // blank -> must fall back to English
        highlights: ['هضبة الجيزة', 'أبو الهول'],
      },
      de: {
        title: 'Privattour zu den Pyramiden von Gizeh',
        overview: 'Entdecken Sie die Großen Pyramiden mit einem privaten Ägyptologen.',
        highlights: ['Gizeh-Plateau', 'Große Sphinx'],
        bestSeason: 'Oktober bis April',
        itineraryTitles: ['Ankunft am Gizeh-Plateau', 'Besuch der Großen Sphinx'],
      },
      fr: {
        title: 'Visite privée des pyramides de Gizeh',
        highlights: [],
      },
    },
  };

  it('returns translated value when present and non-empty across all languages', () => {
    expect(getLocalizedValue(sampleRecord, 'title', 'ar')).toBe('جولة أهرامات الجيزة الخاصة');
    expect(getLocalizedValue(sampleRecord, 'title', 'de')).toBe(
      'Privattour zu den Pyramiden von Gizeh'
    );
    expect(getLocalizedValue(sampleRecord, 'title', 'fr')).toBe(
      'Visite privée des pyramides de Gizeh'
    );
  });

  it('falls back cleanly to English when translation is missing or whitespace-only', () => {
    expect(getLocalizedValue(sampleRecord, 'overview', 'ar')).toBe(sampleRecord.overview);
    expect(getLocalizedValue(sampleRecord, 'title', 'es')).toBe(sampleRecord.title);
    expect(getLocalizedValue(null, 'title', 'de')).toBe('');
  });

  it('resolves localized string arrays and auxiliary nested fields', () => {
    expect(getLocalizedList(sampleRecord, 'highlights', 'ar')).toEqual(['هضبة الجيزة', 'أبو الهول']);
    expect(getLocalizedList(sampleRecord, 'highlights', 'de')).toEqual([
      'Gizeh-Plateau',
      'Große Sphinx',
    ]);
    expect(getLocalizedList(sampleRecord, 'highlights', 'fr')).toEqual([
      'Giza Plateau',
      'Great Sphinx',
    ]);
    expect(getLocalizedList(undefined, 'highlights', 'en')).toEqual([]);

    expect(getLocalizedTransField(sampleRecord, 'bestSeason', 'de', 'Oct - Apr')).toBe(
      'Oktober bis April'
    );
    expect(getLocalizedTransList(sampleRecord, 'itineraryTitles', 'de', [])).toEqual([
      'Ankunft am Gizeh-Plateau',
      'Besuch der Großen Sphinx',
    ]);
  });

  it('formats dates according to the active language locale', () => {
    expect(formatLocalizedDate('2026-10-15', 'de')).toBe('Oktober 2026');
    expect(formatLocalizedDate('2026-10-15', 'en')).toBe('October 2026');
  });
});

function LanguageProbe() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div>
      <span data-testid="current-lang">{language}</span>
      <span data-testid="nav-home">{t('nav_home')}</span>
      <button type="button" onClick={() => setLanguage('ar')}>
        Switch Arabic
      </button>
      <button type="button" onClick={() => setLanguage('de')}>
        Switch German
      </button>
      <button type="button" onClick={() => setLanguage('fr')}>
        Switch French
      </button>
      <button type="button" onClick={() => setLanguage('en')}>
        Switch English
      </button>
    </div>
  );
}

describe('LanguageContext RTL/LTR & Language Switching', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  it('sets lang and dir properly for Arabic (rtl), German (ltr), French (ltr), and English (ltr)', async () => {
    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>
    );

    expect(screen.getByTestId('current-lang')).toHaveTextContent('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');

    fireEvent.click(screen.getByText('Switch Arabic'));
    expect(screen.getByTestId('current-lang')).toHaveTextContent('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(localStorage.getItem('voe_language')).toBe('ar');

    fireEvent.click(screen.getByText('Switch German'));
    expect(screen.getByTestId('current-lang')).toHaveTextContent('de');
    await waitFor(() => {
      expect(screen.getByTestId('nav-home')).toHaveTextContent('Startseite');
    });
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem('voe_language')).toBe('de');

    fireEvent.click(screen.getByText('Switch French'));
    expect(screen.getByTestId('current-lang')).toHaveTextContent('fr');
    await waitFor(() => {
      expect(screen.getByTestId('nav-home')).toHaveTextContent('Accueil');
    });
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('fr');

    fireEvent.click(screen.getByText('Switch English'));
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });
});

describe('Catalog Service Language Query Params & Cache Isolation', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearApiCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes ?lang=<code> on catalog requests and caches each language separately', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [], total: 0 }),
    });

    await fetchTours({ lang: 'de' });
    await fetchTours({ lang: 'fr' });
    await fetchPackages({ lang: 'de' });
    await fetchTours({ lang: 'en' });

    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls[0]).toContain('/tours?lang=de');
    expect(urls[1]).toContain('/tours?lang=fr');
    expect(urls[2]).toContain('/packages?lang=de');
    expect(urls[3]).toContain('/tours?lang=en');
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '../src/utils/localize';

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
      fr: {
        title: 'Visite privée des pyramides de Gizeh',
        highlights: [],
      },
    },
  };

  it('returns translated value when present and non-empty', () => {
    expect(getLocalizedValue(sampleRecord, 'title', 'ar')).toBe('جولة أهرامات الجيزة الخاصة');
    expect(getLocalizedValue(sampleRecord, 'title', 'fr')).toBe('Visite privée des pyramides de Gizeh');
  });

  it('falls back cleanly to English when translation is missing or whitespace-only', () => {
    expect(getLocalizedValue(sampleRecord, 'overview', 'ar')).toBe(sampleRecord.overview);
    expect(getLocalizedValue(sampleRecord, 'title', 'de')).toBe(sampleRecord.title);
    expect(getLocalizedValue(null, 'title', 'ar')).toBe('');
  });

  it('resolves localized string arrays and falls back to English when empty', () => {
    expect(getLocalizedList(sampleRecord, 'highlights', 'ar')).toEqual(['هضبة الجيزة', 'أبو الهول']);
    expect(getLocalizedList(sampleRecord, 'highlights', 'fr')).toEqual(['Giza Plateau', 'Great Sphinx']);
    expect(getLocalizedList(undefined, 'highlights', 'en')).toEqual([]);
  });
});

function LanguageProbe() {
  const { language, setLanguage } = useLanguage();
  return (
    <div>
      <span data-testid="current-lang">{language}</span>
      <button type="button" onClick={() => setLanguage('ar')}>
        Switch Arabic
      </button>
      <button type="button" onClick={() => setLanguage('en')}>
        Switch English
      </button>
    </div>
  );
}

describe('LanguageContext RTL/LTR toggling', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  it('sets dir="rtl" and lang="ar" on Arabic and restores dir="ltr" on English', () => {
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

    fireEvent.click(screen.getByText('Switch English'));
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });
});

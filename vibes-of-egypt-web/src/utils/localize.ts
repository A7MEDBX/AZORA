import { getLanguageLocale } from '@/config/languages';
import type { SupportedLanguage, TranslationsMap } from '@/types';

type TranslatableRecord = {
  translations?: TranslationsMap;
};

/**
 * Safely resolves a localized string field from `record.translations[lang][field]`.
 * Always falls back to the primary English `record[field]` if the translation is
 * missing or blank so no card or detail page ever renders empty.
 */
export function getLocalizedValue<T extends TranslatableRecord>(
  record: T | null | undefined,
  field: keyof T & string,
  lang: SupportedLanguage
): string {
  if (!record) return '';
  if (lang && lang !== 'en') {
    const langEntry = record.translations?.[lang];
    let translated = langEntry?.[field];
    // Backwards compatibility for legacy package_itinerary_days rows stored under `description`
    if (
      (typeof translated !== 'string' || translated.trim().length === 0) &&
      field === 'desc' &&
      langEntry
    ) {
      translated = langEntry.description;
    }
    if (typeof translated === 'string' && translated.trim().length > 0) {
      return translated.trim();
    }
  }
  const fallback = record[field];
  return typeof fallback === 'string' ? fallback : '';
}

/**
 * Safely resolves an auxiliary localized string key stored directly in `record.translations[lang][key]`
 * (for nested objects like `practicalInfo.bestSeason`, `shipInfo.dining`, etc.), falling back to `fallback`.
 */
export function getLocalizedTransField(
  record: TranslatableRecord | null | undefined,
  key: string,
  lang: SupportedLanguage,
  fallback = ''
): string {
  if (record && lang && lang !== 'en') {
    const translated = record.translations?.[lang]?.[key];
    if (typeof translated === 'string' && translated.trim().length > 0) {
      return translated.trim();
    }
  }
  return fallback;
}

/**
 * Safely resolves a localized string[] field (e.g., highlights, inclusions, content).
 * Falls back to the default English array whenever the translation is missing or empty.
 */
export function getLocalizedList<T extends TranslatableRecord>(
  record: T | null | undefined,
  field: keyof T & string,
  lang: SupportedLanguage
): string[] {
  if (!record) return [];
  if (lang && lang !== 'en') {
    const translated = record.translations?.[lang]?.[field];
    if (Array.isArray(translated)) {
      const cleaned = translated.map((item) => String(item ?? '').trim()).filter(Boolean);
      if (cleaned.length > 0) return cleaned;
    }
  }
  const fallback = record[field];
  return Array.isArray(fallback) ? fallback.map((item) => String(item)) : [];
}

/**
 * Safely resolves an auxiliary localized string[] key stored in `record.translations[lang][key]`
 * (e.g., `itineraryTitles`, `itineraryDescs`, `localTips`, `practicalIncluded`).
 */
export function getLocalizedTransList(
  record: TranslatableRecord | null | undefined,
  key: string,
  lang: SupportedLanguage,
  fallback: string[] = []
): string[] {
  if (record && lang && lang !== 'en') {
    const translated = record.translations?.[lang]?.[key];
    if (Array.isArray(translated)) {
      const cleaned = translated.map((item) => String(item ?? '').trim());
      if (cleaned.some(Boolean)) return cleaned;
    }
  }
  return fallback;
}

/**
 * Formats an ISO date or Month-Year string (e.g. "2026-10-15" or "October 2026")
 * using the active language's locale.
 */
export function formatLocalizedDate(
  dateStr: string | undefined,
  lang: SupportedLanguage
): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  if (!trimmed) return '';

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  let parsed: Date | null = null;

  if (isoMatch) {
    const d = new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00Z`);
    if (!Number.isNaN(d.getTime())) parsed = d;
  } else {
    const d = new Date(trimmed);
    if (!Number.isNaN(d.getTime())) parsed = d;
  }

  if (!parsed) return trimmed;

  try {
    return parsed.toLocaleDateString(getLanguageLocale(lang), {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return trimmed;
  }
}

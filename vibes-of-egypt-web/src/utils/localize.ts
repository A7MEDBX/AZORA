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
    const translated = record.translations?.[lang]?.[field];
    if (typeof translated === 'string' && translated.trim().length > 0) {
      return translated.trim();
    }
  }
  const fallback = record[field];
  return typeof fallback === 'string' ? fallback : '';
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

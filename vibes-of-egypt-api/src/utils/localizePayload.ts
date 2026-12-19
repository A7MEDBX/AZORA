import type { SupportedLanguage } from '../config/languages';
import type { TranslationsMap } from '../types/catalog';

const NESTED_OBJECT_KEYS = new Set(['destination']);
const NESTED_ARRAY_KEYS = new Set([
  'destinationDetails',
  'tours',
  'packages',
  'experiences',
  'itinerary',
  'dailyItinerary',
]);

function pickLanguageMap(
  translations: TranslationsMap | null | undefined,
  lang: SupportedLanguage
): TranslationsMap {
  if (lang === 'en' || !translations || typeof translations !== 'object') {
    return {};
  }
  const entry = translations[lang];
  if (entry && typeof entry === 'object' && Object.keys(entry).length > 0) {
    return { [lang]: entry };
  }
  return {};
}

/**
 * Non-mutating helper that trims `translations` JSONB blobs down to only the
 * requested language (or `{}` for English) on an item and its known nested
 * catalog relations. Shrinks API JSON responses by ~70–85%.
 */
export function slimTranslationsForLang<T>(item: T, lang: SupportedLanguage): T {
  if (!item || typeof item !== 'object') {
    return item;
  }

  if (Array.isArray(item)) {
    return item.map((el) => slimTranslationsForLang(el, lang)) as unknown as T;
  }

  const source = item as Record<string, unknown>;
  const cloned: Record<string, unknown> = { ...source };

  if ('translations' in source) {
    cloned.translations = pickLanguageMap(
      source.translations as TranslationsMap | null | undefined,
      lang
    );
  }

  for (const key of NESTED_OBJECT_KEYS) {
    const val = source[key];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      cloned[key] = slimTranslationsForLang(val, lang);
    }
  }

  for (const key of NESTED_ARRAY_KEYS) {
    const val = source[key];
    if (Array.isArray(val)) {
      cloned[key] = val.map((el) => slimTranslationsForLang(el, lang));
    }
  }

  return cloned as T;
}

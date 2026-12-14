export const SUPPORTED_LANGUAGES = ['en', 'ar', 'de', 'fr', 'es', 'ja', 'ru'] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

export const TARGET_LANGUAGES: readonly Exclude<SupportedLanguage, 'en'>[] = [
  'ar',
  'de',
  'fr',
  'es',
  'ja',
  'ru',
] as const;

export function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return (
    typeof value === 'string' &&
    (SUPPORTED_LANGUAGES as readonly string[]).includes(value.toLowerCase())
  );
}

/**
 * Resolves the requested language from `?lang=<code>` (priority) or the HTTP `Accept-Language` header.
 * Always falls back safely to `'en'`.
 */
export function resolveRequestedLanguage(
  langParam?: unknown,
  acceptLanguageHeader?: string
): SupportedLanguage {
  if (typeof langParam === 'string' && langParam.trim().length > 0) {
    const primary = langParam.trim().toLowerCase().split(/[-_]/)[0];
    if (isSupportedLanguage(primary)) {
      return primary;
    }
  }

  if (typeof acceptLanguageHeader === 'string' && acceptLanguageHeader.trim().length > 0) {
    const candidates = acceptLanguageHeader
      .split(',')
      .map((part) => {
        const [rawTag, ...params] = part.trim().split(';');
        const qParam = params.find((p) => p.trim().startsWith('q='));
        const q = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
        const primary = (rawTag ?? '').trim().toLowerCase().split(/[-_]/)[0];
        return { primary, q: Number.isNaN(q) ? 0 : q };
      })
      .filter((entry) => entry.primary.length > 0 && entry.q > 0)
      .sort((a, b) => b.q - a.q);

    for (const candidate of candidates) {
      if (isSupportedLanguage(candidate.primary)) {
        return candidate.primary;
      }
    }
  }

  return DEFAULT_LANGUAGE;
}

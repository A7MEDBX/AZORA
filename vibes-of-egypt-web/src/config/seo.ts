import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  isSupportedLanguage,
  type SupportedLanguage,
} from '@/config/languages';

export const SITE_NAME = 'Vibes of Egypt';

function resolveSiteUrl(): string {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL
      ? String(import.meta.env.VITE_SITE_URL).trim()
      : '';
  if (configured && /^https:\/\/[a-z0-9.-]+/i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return 'https://vibesofegypt.com';
}

export const SITE_URL = resolveSiteUrl();

export const DEFAULT_TITLE =
  'Egypt Private Tours, Luxury Nile Cruises & Travel Packages | Vibes of Egypt';

export const DEFAULT_DESCRIPTION =
  'Explore Egypt with licensed Egyptologists on bespoke private Cairo, Luxor & Aswan tours, 5-star Nile cruises, boutique Dahabiyas, and tailor-made packages.';

export const DEFAULT_OG_IMAGE =
  'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1200&q=80';

export const NON_DEFAULT_LANGUAGES = SUPPORTED_LANGUAGES.filter(
  (lang): lang is Exclude<SupportedLanguage, 'en'> => lang !== DEFAULT_LANGUAGE
);

export const LOCALE_OG_MAP: Record<SupportedLanguage, string> = {
  en: 'en_US',
  ar: 'ar_EG',
  de: 'de_DE',
  fr: 'fr_FR',
  es: 'es_ES',
  ja: 'ja_JP',
  ru: 'ru_RU',
};

/**
 * Verified organization details already published on the Vibes of Egypt site
 * (Footer, Header, About, Contact). Never invent unverified fields or social URLs.
 */
export const VERIFIED_BUSINESS = {
  name: 'Vibes of Egypt',
  url: SITE_URL,
  logo: `${SITE_URL}/favicon.png`,
  email: 'info@vibesofegypt.com',
  telephone: '+20-10-1000-4831',
  license: 'Egyptian Ministry of Tourism Lic. #2948',
  address: {
    streetAddress: 'Mohamed Farid Street',
    addressLocality: 'Luxor',
    addressCountry: 'EG',
  },
} as const;

export interface ParsedLocalePath {
  lang: SupportedLanguage | null;
  basePath: string;
  isExplicitDefault: boolean;
}

/**
 * Normalizes a pathname: removes query/hash, collapses slashes, ensures leading "/",
 * and strips trailing slashes except for root "/".
 */
export function normalizePathname(input: string): string {
  const withoutHash = input.split('#')[0] ?? '';
  const withoutQuery = withoutHash.split('?')[0] ?? '';
  const collapsed = withoutQuery.replace(/\/{2,}/g, '/');
  const withLeading = collapsed.startsWith('/') ? collapsed : `/${collapsed}`;
  if (withLeading.length > 1 && withLeading.endsWith('/')) {
    return withLeading.replace(/\/+$/, '') || '/';
  }
  return withLeading || '/';
}

/**
 * Extracts a leading locale prefix (e.g. "/ar/destinations" -> lang: "ar", basePath: "/destinations").
 * Also detects explicit "/en/..." so routes can redirect cleanly to canonical unprefixed URLs.
 */
export function extractLocaleFromPathname(pathname: string): ParsedLocalePath {
  const normalized = normalizePathname(pathname);
  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 0) {
    return { lang: null, basePath: '/', isExplicitDefault: false };
  }

  const first = segments[0].toLowerCase();
  if (isSupportedLanguage(first)) {
    const rest = segments.slice(1);
    const basePath = rest.length > 0 ? `/${rest.join('/')}` : '/';
    return {
      lang: first,
      basePath,
      isExplicitDefault: first === DEFAULT_LANGUAGE,
    };
  }

  return { lang: null, basePath: normalized, isExplicitDefault: false };
}

/**
 * Strips any leading supported language prefix and normalizes the base path.
 */
export function stripLocalePrefix(pathname: string): string {
  return extractLocaleFromPathname(pathname).basePath;
}

/**
 * Produces a language-aware internal URL while preserving query strings & hashes.
 * English ("en") stays unprefixed to preserve 100% of existing canonical URLs.
 */
export function localizePath(path: string, lang: SupportedLanguage): string {
  if (!path) return lang === DEFAULT_LANGUAGE ? '/' : `/${lang}`;

  // Never alter external links, mailto, tel, or pure anchor fragments
  if (/^(https?:|mailto:|tel:|#)/i.test(path)) {
    return path;
  }

  const hashIdx = path.indexOf('#');
  const hash = hashIdx >= 0 ? path.slice(hashIdx) : '';
  const beforeHash = hashIdx >= 0 ? path.slice(0, hashIdx) : path;

  const queryIdx = beforeHash.indexOf('?');
  const query = queryIdx >= 0 ? beforeHash.slice(queryIdx) : '';
  const rawPathname = queryIdx >= 0 ? beforeHash.slice(0, queryIdx) : beforeHash;

  const basePath = stripLocalePrefix(rawPathname || '/');

  if (lang === DEFAULT_LANGUAGE) {
    return `${basePath}${query}${hash}`;
  }

  const prefixed = basePath === '/' ? `/${lang}` : `/${lang}${basePath}`;
  return `${prefixed}${query}${hash}`;
}

/**
 * Builds an absolute canonical HTTPS URL on the canonical production origin.
 */
export function buildCanonicalUrl(pathname: string, lang?: SupportedLanguage): string {
  const parsed = extractLocaleFromPathname(pathname);
  const resolvedLang = lang ?? parsed.lang ?? DEFAULT_LANGUAGE;
  const localizedPath = localizePath(parsed.basePath, resolvedLang);
  if (localizedPath === '/') {
    return `${SITE_URL}/`;
  }
  return `${SITE_URL}${localizedPath}`;
}

export interface HreflangAlternate {
  hreflang: string;
  href: string;
}

/**
 * Builds bidirectional, self-referencing hreflang links for all 7 supported languages + x-default.
 */
export function buildHreflangAlternates(pathname: string): HreflangAlternate[] {
  const basePath = stripLocalePrefix(pathname);
  const alternates: HreflangAlternate[] = SUPPORTED_LANGUAGES.map((code) => ({
    hreflang: code,
    href: buildCanonicalUrl(basePath, code),
  }));
  alternates.push({
    hreflang: 'x-default',
    href: buildCanonicalUrl(basePath, DEFAULT_LANGUAGE),
  });
  return alternates;
}

/**
 * Formats a page title cleanly without duplicating "| Vibes of Egypt".
 */
export function formatPageTitle(title?: string, brand = SITE_NAME): string {
  const cleaned = (title ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return DEFAULT_TITLE;
  if (cleaned.toLowerCase().includes(brand.toLowerCase())) {
    return cleaned;
  }
  return `${cleaned} | ${brand}`;
}

/**
 * Trims meta descriptions cleanly at a word boundary to stay within search-engine snippet limits.
 */
export function truncateMetaDescription(description?: string, maxLen = 160): string {
  const cleaned = (description ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return DEFAULT_DESCRIPTION;
  if (cleaned.length <= maxLen) return cleaned;

  const slice = cleaned.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[,.;:–—-]+$/, '').trim()}…`;
}

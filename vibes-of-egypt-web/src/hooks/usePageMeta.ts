import { useEffect } from 'react';
import { useInRouterContext, useLocation } from 'react-router-dom';
import { SUPPORTED_LANGUAGES } from '@/config/languages';
import {
  DEFAULT_OG_IMAGE,
  LOCALE_OG_MAP,
  SITE_NAME,
  buildCanonicalUrl,
  buildHreflangAlternates,
  formatPageTitle,
  stripLocalePrefix,
  truncateMetaDescription,
} from '@/config/seo';
import { useLanguage } from '@/context/LanguageContext';

export interface PageMetaOptions {
  title?: string;
  description?: string;
  image?: string;
  type?: 'website' | 'article';
  /** Explicit robots directive, e.g. 'noindex, follow' or 'noindex, nofollow'. */
  robots?: string;
  /** Convenience flag for 404 / error / non-indexable pages (sets noindex, nofollow & omits canonical/hreflang). */
  noindex?: boolean;
  /** Optional explicit canonical base path override (e.g. '/filter'). */
  canonicalPath?: string;
  /** Override whether to emit bidirectional hreflang links (defaults to true for indexable routes). */
  includeHreflang?: boolean;
}

function useSafePathname(): string {
  const inRouter = useInRouterContext();
  // Safe conditional: router context does not change between renders for a mounted tree
  const routerLocation = inRouter ? useLocation() : null;
  if (routerLocation) {
    return routerLocation.pathname;
  }
  if (typeof window !== 'undefined') {
    return window.location.pathname || '/';
  }
  return '/';
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let meta = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attr, key);
    document.head.appendChild(meta);
  }
  meta.content = content;
}

/**
 * Custom hook for dynamic SEO title, meta description, robots, canonical URL,
 * Open Graph (including og:locale & alternates), Twitter Cards, and bidirectional hreflang links.
 */
export function usePageMeta({
  title,
  description,
  image,
  type = 'website',
  robots,
  noindex = false,
  canonicalPath,
  includeHreflang,
}: PageMetaOptions): void {
  const pathname = useSafePathname();
  const { language } = useLanguage();

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const formattedTitle = formatPageTitle(title);
    document.title = formattedTitle;

    const finalDesc = truncateMetaDescription(description);
    const finalImg = image && image.trim().length > 0 ? image.trim() : DEFAULT_OG_IMAGE;

    const resolvedRobots = robots ?? (noindex ? 'noindex, nofollow' : 'index, follow');
    const isNoindex = resolvedRobots.toLowerCase().includes('noindex');
    const isHard404 = noindex && !robots;

    const targetPath = canonicalPath ?? stripLocalePrefix(pathname);
    const canonicalUrl = buildCanonicalUrl(targetPath, language);

    // Primary Meta
    upsertMeta('name', 'description', finalDesc);
    upsertMeta('name', 'robots', resolvedRobots);

    // Open Graph
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:title', formattedTitle);
    upsertMeta('property', 'og:description', finalDesc);
    upsertMeta('property', 'og:image', finalImg);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:locale', LOCALE_OG_MAP[language]);

    // Sync og:locale:alternate tags
    document
      .querySelectorAll('meta[property="og:locale:alternate"][data-voe-og-alt="true"]')
      .forEach((el) => el.remove());
    for (const code of SUPPORTED_LANGUAGES) {
      if (code === language) continue;
      const altMeta = document.createElement('meta');
      altMeta.setAttribute('property', 'og:locale:alternate');
      altMeta.setAttribute('data-voe-og-alt', 'true');
      altMeta.content = LOCALE_OG_MAP[code];
      document.head.appendChild(altMeta);
    }

    // Twitter Cards (also clean up any legacy malformed property="twitter:image" tag)
    document
      .querySelectorAll('meta[property="twitter:image"]')
      .forEach((el) => el.remove());
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', formattedTitle);
    upsertMeta('name', 'twitter:description', finalDesc);
    upsertMeta('name', 'twitter:image', finalImg);

    // Canonical Link: omit on hard 404 / noindex error pages to avoid indexing traps
    const existingCanonicals = document.querySelectorAll('link[rel="canonical"]');
    if (isHard404) {
      existingCanonicals.forEach((el) => el.remove());
    } else {
      let canonical = existingCanonicals[0] as HTMLLinkElement | undefined;
      for (let i = 1; i < existingCanonicals.length; i += 1) {
        existingCanonicals[i].remove();
      }
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.href = canonicalUrl;
    }

    // Bidirectional hreflang alternates: emit ONLY for indexable pages
    const shouldEmitHreflang = includeHreflang ?? !isNoindex;
    document
      .querySelectorAll('link[rel="alternate"][data-voe-hreflang="true"]')
      .forEach((el) => el.remove());

    if (shouldEmitHreflang) {
      const alternates = buildHreflangAlternates(targetPath);
      for (const alt of alternates) {
        const link = document.createElement('link');
        link.rel = 'alternate';
        link.hreflang = alt.hreflang;
        link.href = alt.href;
        link.setAttribute('data-voe-hreflang', 'true');
        document.head.appendChild(link);
      }
    }
  }, [title, description, image, type, robots, noindex, canonicalPath, includeHreflang, pathname, language]);
}

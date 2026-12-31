import type { SupportedLanguage } from '@/config/languages';
import { stripLocalePrefix } from '@/config/seo';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import {
  fetchCruiseBySlug,
  fetchCruises,
  fetchDestinationBySlug,
  fetchDestinations,
  fetchExperienceBySlug,
  fetchExperiences,
  fetchHomePageData,
  fetchJournalArticleBySlug,
  fetchJournalArticles,
  fetchPackageBySlug,
  fetchPackages,
  fetchReviews,
  fetchSpecialOffers,
  fetchTourBySlug,
  fetchTours,
} from '@/services/catalogService';

const CLD_COVER_BASE =
  'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:good,w_1440,h_810,c_fill,g_auto';

const ROUTE_HERO_PRELOAD_MAP: Record<string, string> = {
  '/': 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1600&q=80&fm=webp',
  '/destinations': `${CLD_COVER_BASE}/v1797242163/vibes-of-egypt/page-covers/destinations.jpg`,
  '/tours': `${CLD_COVER_BASE}/v1797242167/vibes-of-egypt/page-covers/tours.jpg`,
  '/packages': `${CLD_COVER_BASE}/v1797242184/vibes-of-egypt/page-covers/packages.jpg`,
  '/nile-cruises': `${CLD_COVER_BASE}/v1797242187/vibes-of-egypt/page-covers/nile-cruises.jpg`,
  '/experiences': `${CLD_COVER_BASE}/v1797242201/vibes-of-egypt/page-covers/experiences.jpg`,
  '/special-offers': `${CLD_COVER_BASE}/v1797242225/vibes-of-egypt/page-covers/special-offers.jpg`,
  '/journal': `${CLD_COVER_BASE}/v1797242230/vibes-of-egypt/page-covers/journal.jpg`,
  '/plan-your-trip': `${CLD_COVER_BASE}/v1797242247/vibes-of-egypt/page-covers/plan-your-trip.jpg`,
  '/about': `${CLD_COVER_BASE}/v1797242248/vibes-of-egypt/page-covers/about.jpg`,
  '/contact': `${CLD_COVER_BASE}/v1797242262/vibes-of-egypt/page-covers/contact.jpg`,
  '/filter': `${CLD_COVER_BASE}/v1797242282/vibes-of-egypt/page-covers/filter.jpg`,
  '/search': `${CLD_COVER_BASE}/v1797242288/vibes-of-egypt/page-covers/search.jpg`,
  '/travel-tips': `${CLD_COVER_BASE}/v1797242293/vibes-of-egypt/page-covers/travel-tips.jpg`,
  '/faq': `${CLD_COVER_BASE}/v1797242295/vibes-of-egypt/page-covers/faq.jpg`,
  '/privacy-policy': `${CLD_COVER_BASE}/v1797242308/vibes-of-egypt/page-covers/privacy-policy.jpg`,
  '/terms-and-conditions': `${CLD_COVER_BASE}/v1797242329/vibes-of-egypt/page-covers/terms-and-conditions.jpg`,
  '/cancellation-policy': `${CLD_COVER_BASE}/v1797242342/vibes-of-egypt/page-covers/cancellation-policy.jpg`,
  '/reviews': `${CLD_COVER_BASE}/v1797242225/vibes-of-egypt/page-covers/special-offers.jpg`,
};

function preloadHeroImageForPath(path: string): void {
  if (typeof document === 'undefined') return;
  const rawHeroUrl = ROUTE_HERO_PRELOAD_MAP[path];
  if (!rawHeroUrl) return;
  if (document.querySelector('link[data-voe-hero-preload="true"]')) return;

  const responsive = buildResponsiveImageProps(rawHeroUrl, 'hero');
  if (!responsive.src) return;

  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = responsive.src;
  if (responsive.srcSet) {
    link.setAttribute('imagesrcset', responsive.srcSet);
  }
  if (responsive.sizes) {
    link.setAttribute('imagesizes', responsive.sizes);
  }
  link.setAttribute('fetchpriority', 'high');
  link.setAttribute('data-voe-hero-preload', 'true');
  document.head.appendChild(link);
}

function swallow(promise: Promise<unknown>): void {
  void promise.catch(() => undefined);
}

/**
 * Fires the active route's LCP hero image preload & catalog API fetch(es)
 * immediately at boot — in parallel with React hydration, lazy route chunk
 * loading, and locale JSON loading — eliminating lazy-chunk LCP waterfalls.
 */
export function prefetchCurrentRoute(pathname: string, lang: SupportedLanguage): void {
  const path = stripLocalePrefix(pathname);
  preloadHeroImageForPath(path);

  if (path === '/') {
    swallow(fetchHomePageData(lang));
    return;
  }

  if (path === '/destinations') {
    swallow(fetchDestinations(lang));
    return;
  }
  const destMatch = /^\/destinations\/([^/]+)$/.exec(path);
  if (destMatch) {
    swallow(fetchDestinationBySlug(decodeURIComponent(destMatch[1]), lang));
    return;
  }

  if (path === '/tours') {
    swallow(fetchTours({ lang }));
    return;
  }
  const tourMatch = /^\/tours\/([^/]+)$/.exec(path);
  if (tourMatch) {
    const slug = decodeURIComponent(tourMatch[1]);
    swallow(fetchTourBySlug(slug, lang));
    swallow(fetchReviews({ targetType: 'tour', targetId: slug, lang }));
    return;
  }

  if (path === '/packages') {
    swallow(fetchPackages({ lang }));
    return;
  }
  const pkgMatch = /^\/packages\/([^/]+)$/.exec(path);
  if (pkgMatch) {
    const slug = decodeURIComponent(pkgMatch[1]);
    swallow(fetchPackageBySlug(slug, lang));
    swallow(fetchReviews({ targetType: 'package', targetId: slug, lang }));
    return;
  }

  if (path === '/nile-cruises') {
    swallow(fetchCruises({ lang }));
    return;
  }
  const cruiseMatch = /^\/nile-cruises\/([^/]+)$/.exec(path);
  if (cruiseMatch) {
    const slug = decodeURIComponent(cruiseMatch[1]);
    swallow(fetchCruiseBySlug(slug, lang));
    swallow(fetchReviews({ targetType: 'cruise', targetId: slug, lang }));
    return;
  }

  if (path === '/experiences') {
    swallow(fetchExperiences({ lang }));
    return;
  }
  const expMatch = /^\/experiences\/([^/]+)$/.exec(path);
  if (expMatch) {
    const slug = decodeURIComponent(expMatch[1]);
    swallow(fetchExperienceBySlug(slug, lang));
    swallow(fetchReviews({ targetType: 'experience', targetId: slug, lang }));
    return;
  }

  if (path === '/special-offers') {
    swallow(fetchSpecialOffers(lang));
    return;
  }

  if (path === '/journal') {
    swallow(fetchJournalArticles({ lang }));
    return;
  }
  const journalMatch = /^\/journal\/([^/]+)$/.exec(path);
  if (journalMatch) {
    swallow(fetchJournalArticleBySlug(decodeURIComponent(journalMatch[1]), lang));
  }
}

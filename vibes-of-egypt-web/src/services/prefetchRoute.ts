import type { SupportedLanguage } from '@/config/languages';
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

function swallow(promise: Promise<unknown>): void {
  void promise.catch(() => undefined);
}

/**
 * Fires the active route's catalog API fetch(es) immediately at boot — in
 * parallel with React hydration, lazy route chunk loading, and locale JSON
 * loading — eliminating the ~350–560ms idle gap before API calls start.
 */
export function prefetchCurrentRoute(pathname: string, lang: SupportedLanguage): void {
  const path = pathname.replace(/\/+$/, '') || '/';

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

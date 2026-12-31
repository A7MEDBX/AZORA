import React, { Suspense, lazy, useMemo } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import { NON_DEFAULT_LANGUAGES, stripLocalePrefix } from '@/config/seo';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildGlobalSiteGraph } from '@/utils/structuredData';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { FloatingActions } from '@/components/layout/FloatingActions';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { LuxuryLoader } from '@/components/ui/LuxuryLoader';
import { ErrorBoundary } from '@/components/ErrorBoundary';

// Keep HomePage eager for zero-waterfall initial "/" render
import HomePage from '@/pages/HomePage';

// Lazy-load all secondary pages (isolates heavy routes like FilterPage + lucide-react)
const DestinationsPage = lazy(() => import('@/pages/DestinationsPage'));
const DestinationDetailPage = lazy(() => import('@/pages/DestinationDetailPage'));
const ToursPage = lazy(() => import('@/pages/ToursPage'));
const TourDetailPage = lazy(() => import('@/pages/TourDetailPage'));
const PackagesPage = lazy(() => import('@/pages/PackagesPage'));
const PackageDetailPage = lazy(() => import('@/pages/PackageDetailPage'));
const NileCruisesPage = lazy(() => import('@/pages/NileCruisesPage'));
const CruiseDetailPage = lazy(() => import('@/pages/CruiseDetailPage'));
const ExperiencesPage = lazy(() => import('@/pages/ExperiencesPage'));
const ExperienceDetailPage = lazy(() => import('@/pages/ExperienceDetailPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const JournalPage = lazy(() => import('@/pages/JournalPage'));
const JournalDetailPage = lazy(() => import('@/pages/JournalDetailPage'));
const TravelTipsPage = lazy(() => import('@/pages/TravelTipsPage'));
const FilterPage = lazy(() => import('@/pages/FilterPage'));
const PlanYourTripPage = lazy(() => import('@/pages/PlanYourTripPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const FaqPage = lazy(() => import('@/pages/FaqPage'));
const SpecialOffersPage = lazy(() => import('@/pages/SpecialOffersPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const PrivacyPolicyPage = lazy(() => import('@/pages/PrivacyPolicyPage'));
const TermsAndConditionsPage = lazy(() => import('@/pages/TermsAndConditionsPage'));
const CancellationPolicyPage = lazy(() => import('@/pages/CancellationPolicyPage'));
const ReviewsPage = lazy(() => import('@/pages/ReviewsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

/**
 * Redirects explicit /en and /en/* paths cleanly to their canonical unprefixed English URLs.
 */
function RedirectDefaultLocalePrefix() {
  const location = useLocation();
  const basePath = stripLocalePrefix(location.pathname);
  return <Navigate to={`${basePath}${location.search}${location.hash}`} replace />;
}

/**
 * Injects global verified TravelAgency/Organization + WebSite JSON-LD across the app.
 */
function GlobalStructuredData() {
  const { language } = useLanguage();
  const schema = useMemo(() => buildGlobalSiteGraph(language), [language]);
  useJsonLd('global-site', schema);
  return null;
}

function renderPublicRoutes(prefix = '') {
  const p = (subpath: string) => {
    if (!prefix) return subpath;
    return subpath === '/' ? prefix : `${prefix}${subpath}`;
  };

  return (
    <React.Fragment key={prefix || 'default'}>
      <Route path={p('/')} element={<HomePage />} />
      <Route path={p('/destinations')} element={<DestinationsPage />} />
      <Route path={p('/destinations/:slug')} element={<DestinationDetailPage />} />
      <Route path={p('/tours')} element={<ToursPage />} />
      <Route path={p('/tours/:slug')} element={<TourDetailPage />} />
      <Route path={p('/packages')} element={<PackagesPage />} />
      <Route path={p('/packages/:slug')} element={<PackageDetailPage />} />
      <Route path={p('/nile-cruises')} element={<NileCruisesPage />} />
      <Route path={p('/nile-cruises/:slug')} element={<CruiseDetailPage />} />
      <Route path={p('/experiences')} element={<ExperiencesPage />} />
      <Route path={p('/experiences/:slug')} element={<ExperienceDetailPage />} />
      <Route path={p('/about')} element={<AboutPage />} />
      <Route path={p('/journal')} element={<JournalPage />} />
      <Route path={p('/journal/:slug')} element={<JournalDetailPage />} />
      <Route path={p('/travel-tips')} element={<TravelTipsPage />} />
      <Route path={p('/filter')} element={<FilterPage />} />
      <Route path={p('/plan-your-trip')} element={<PlanYourTripPage />} />
      <Route path={p('/contact')} element={<ContactPage />} />
      <Route path={p('/faq')} element={<FaqPage />} />
      <Route path={p('/special-offers')} element={<SpecialOffersPage />} />
      <Route path={p('/search')} element={<SearchPage />} />
      <Route path={p('/privacy-policy')} element={<PrivacyPolicyPage />} />
      <Route path={p('/terms-and-conditions')} element={<TermsAndConditionsPage />} />
      <Route path={p('/cancellation-policy')} element={<CancellationPolicyPage />} />
      <Route path={p('/reviews')} element={<ReviewsPage />} />
    </React.Fragment>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <GlobalStructuredData />
      <ScrollToTop />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} style={{ minHeight: '100vh' }}>
        <ErrorBoundary>
          <Suspense fallback={<LuxuryLoader />}>
            <Routes>
              {/* Canonical unprefixed English routes (also x-default) */}
              {renderPublicRoutes('')}

              {/* Redirect explicit /en and /en/* to canonical unprefixed English */}
              <Route path="/en" element={<RedirectDefaultLocalePrefix />} />
              <Route path="/en/*" element={<RedirectDefaultLocalePrefix />} />

              {/* Localized URL routes for ar, de, fr, es, ja, ru */}
              {NON_DEFAULT_LANGUAGES.map((lang) => renderPublicRoutes(`/${lang}`))}

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <FloatingActions />
    </LanguageProvider>
  );
}

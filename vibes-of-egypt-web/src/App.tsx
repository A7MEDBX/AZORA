import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { LanguageProvider } from '@/context/LanguageContext';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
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
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

function RouteLoadingFallback() {
  return (
    <div
      style={{
        minHeight: 'calc(100vh - 80px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--color-egyptian-gold, #c99a43)',
        fontFamily: 'var(--font-heading)',
        fontSize: '1rem',
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
      }}
    >
      Loading...
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ScrollToTop />
      <Header />
      <main style={{ minHeight: 'calc(100vh - 80px)' }}>
        <ErrorBoundary>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/destinations" element={<DestinationsPage />} />
              <Route path="/destinations/:slug" element={<DestinationDetailPage />} />
              <Route path="/tours" element={<ToursPage />} />
              <Route path="/tours/:slug" element={<TourDetailPage />} />
              <Route path="/packages" element={<PackagesPage />} />
              <Route path="/packages/:slug" element={<PackageDetailPage />} />
              <Route path="/nile-cruises" element={<NileCruisesPage />} />
              <Route path="/nile-cruises/:slug" element={<CruiseDetailPage />} />
              <Route path="/experiences" element={<ExperiencesPage />} />
              <Route path="/experiences/:slug" element={<ExperienceDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/journal/:slug" element={<JournalDetailPage />} />
              <Route path="/travel-tips" element={<TravelTipsPage />} />
              <Route path="/filter" element={<FilterPage />} />
              <Route path="/plan-your-trip" element={<PlanYourTripPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/special-offers" element={<SpecialOffersPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms-and-conditions" element={<TermsAndConditionsPage />} />
              <Route path="/cancellation-policy" element={<CancellationPolicyPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </LanguageProvider>
  );
}

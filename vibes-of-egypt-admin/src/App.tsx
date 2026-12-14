import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/components/AdminLayout';
import { RequireAdmin } from '@/components/RequireAdmin';
import { AuthProvider } from '@/context/AuthContext';
import { NotificationsProvider } from '@/context/NotificationsContext';
import { ToastProvider } from '@/context/ToastContext';

// Lazy-loaded routes so Recharts and heavy CRUD forms only load when visited
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const CruisesListPage = lazy(() =>
  import('@/pages/catalog/CruisesPage').then((m) => ({ default: m.CruisesListPage }))
);
const CruiseFormPage = lazy(() =>
  import('@/pages/catalog/CruisesPage').then((m) => ({ default: m.CruiseFormPage }))
);
const DestinationsListPage = lazy(() =>
  import('@/pages/catalog/DestinationsPage').then((m) => ({ default: m.DestinationsListPage }))
);
const DestinationFormPage = lazy(() =>
  import('@/pages/catalog/DestinationsPage').then((m) => ({ default: m.DestinationFormPage }))
);
const ExperiencesListPage = lazy(() =>
  import('@/pages/catalog/ExperiencesPage').then((m) => ({ default: m.ExperiencesListPage }))
);
const ExperienceFormPage = lazy(() =>
  import('@/pages/catalog/ExperiencesPage').then((m) => ({ default: m.ExperienceFormPage }))
);
const JournalListPage = lazy(() =>
  import('@/pages/catalog/JournalPage').then((m) => ({ default: m.JournalListPage }))
);
const JournalFormPage = lazy(() =>
  import('@/pages/catalog/JournalPage').then((m) => ({ default: m.JournalFormPage }))
);
const PackagesListPage = lazy(() =>
  import('@/pages/catalog/PackagesPage').then((m) => ({ default: m.PackagesListPage }))
);
const PackageFormPage = lazy(() =>
  import('@/pages/catalog/PackagesPage').then((m) => ({ default: m.PackageFormPage }))
);
const SpecialOffersListPage = lazy(() =>
  import('@/pages/catalog/SpecialOffersPage').then((m) => ({ default: m.SpecialOffersListPage }))
);
const SpecialOfferFormPage = lazy(() =>
  import('@/pages/catalog/SpecialOffersPage').then((m) => ({ default: m.SpecialOfferFormPage }))
);
const ToursListPage = lazy(() =>
  import('@/pages/catalog/ToursPage').then((m) => ({ default: m.ToursListPage }))
);
const TourFormPage = lazy(() =>
  import('@/pages/catalog/ToursPage').then((m) => ({ default: m.TourFormPage }))
);
const InquiriesPage = lazy(() =>
  import('@/pages/operations/InquiriesPage').then((m) => ({ default: m.InquiriesPage }))
);
const ReviewsPage = lazy(() =>
  import('@/pages/operations/ReviewsPage').then((m) => ({ default: m.ReviewsPage }))
);
const TripPlansPage = lazy(() =>
  import('@/pages/operations/TripPlansPage').then((m) => ({ default: m.TripPlansPage }))
);

function AdminRouteFallback() {
  return (
    <div
      style={{
        minHeight: '50vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
        fontSize: '0.88rem',
      }}
    >
      Loading view…
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <NotificationsProvider>
            <Suspense fallback={<AdminRouteFallback />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />

              <Route
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route path="/" element={<DashboardPage />} />

                {/* Catalog CRUD */}
                <Route path="/destinations" element={<DestinationsListPage />} />
                <Route path="/destinations/new" element={<DestinationFormPage />} />
                <Route path="/destinations/:id/edit" element={<DestinationFormPage />} />

                <Route path="/tours" element={<ToursListPage />} />
                <Route path="/tours/new" element={<TourFormPage />} />
                <Route path="/tours/:id/edit" element={<TourFormPage />} />

                <Route path="/packages" element={<PackagesListPage />} />
                <Route path="/packages/new" element={<PackageFormPage />} />
                <Route path="/packages/:id/edit" element={<PackageFormPage />} />

                <Route path="/cruises" element={<CruisesListPage />} />
                <Route path="/cruises/new" element={<CruiseFormPage />} />
                <Route path="/cruises/:id/edit" element={<CruiseFormPage />} />

                <Route path="/experiences" element={<ExperiencesListPage />} />
                <Route path="/experiences/new" element={<ExperienceFormPage />} />
                <Route path="/experiences/:id/edit" element={<ExperienceFormPage />} />

                <Route path="/special-offers" element={<SpecialOffersListPage />} />
                <Route path="/special-offers/new" element={<SpecialOfferFormPage />} />
                <Route path="/special-offers/:id/edit" element={<SpecialOfferFormPage />} />

                <Route path="/journal" element={<JournalListPage />} />
                <Route path="/journal/new" element={<JournalFormPage />} />
                <Route path="/journal/:id/edit" element={<JournalFormPage />} />

                {/* Operations */}
                <Route path="/inquiries" element={<InquiriesPage />} />
                <Route path="/trip-plans" element={<TripPlansPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </NotificationsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

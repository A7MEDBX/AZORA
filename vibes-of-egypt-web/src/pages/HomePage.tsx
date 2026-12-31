import React, { Suspense, lazy, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchHomePageData, type HomePageData } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { CardGridSkeleton } from '@/components/ui/Skeleton';
import { Reveal } from '@/components/ui/Reveal';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { WhyVibesSection } from '@/components/home/WhyVibesSection';
import { StatsCounterSection } from '@/components/home/StatsCounterSection';
import { VisaLogo, MastercardLogo, PayPalLogo } from '@/components/ui/PaymentLogos';
import { usePageMeta } from '@/hooks/usePageMeta';
import { DestinationCard } from '@/components/cards/DestinationCard';
import { TourCard } from '@/components/cards/TourCard';
import { PackageCard } from '@/components/cards/PackageCard';
import { CruiseCard } from '@/components/cards/CruiseCard';
import styles from './Home.module.css';

const ReviewsSection = lazy(() =>
  import('@/components/ui/ReviewsSection').then((m) => ({ default: m.ReviewsSection }))
);

const EMPTY_HOME_DATA: HomePageData = {
  destinations: [],
  tours: [],
  packages: [],
  cruises: [],
  reviews: [],
};

export default function HomePage() {
  const { language, t, localizePath } = useLanguage();
  const navigate = useNavigate();

  usePageMeta({
    title: t(
      'home_seo_title',
      'Egypt Private Tours, Luxury Nile Cruises & Travel Packages | Vibes of Egypt'
    ),
    description: t(
      'home_seo_desc',
      'Explore Egypt with licensed Egyptologists on bespoke private Cairo, Luxor & Aswan tours, 5-star Nile cruises, boutique Dahabiyas, and tailor-made packages.'
    ),
  });

  const [searchCity, setSearchCity] = useState('all');
  const [searchCategory, setSearchCategory] = useState('all');
  const [searchDuration, setSearchDuration] = useState('any');

  const { data: homeData, isLoading: loadingHome } = useAsyncData(
    () => fetchHomePageData(language),
    [language],
    EMPTY_HOME_DATA
  );

  const featuredDestinations = homeData.destinations;
  const featuredTours = homeData.tours;
  const featuredPackages = homeData.packages;
  const featuredCruises = homeData.cruises;
  const topReviews = homeData.reviews;
  const loadingDestinations = loadingHome;
  const loadingTours = loadingHome;
  const loadingPackages = loadingHome;
  const loadingCruises = loadingHome;

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCity !== 'all') {
      params.set('q', searchCity);
    }
    const typeMap: Record<string, string> = {
      'private-tours': 'tour',
      packages: 'package',
      cruises: 'cruise',
    };
    if (searchCategory !== 'all' && typeMap[searchCategory]) {
      params.set('type', typeMap[searchCategory]);
    }
    if (searchDuration !== 'any') {
      params.set('duration', searchDuration);
    }
    const qs = params.toString();
    if (qs) {
      navigate(localizePath(`/search?${qs}`));
      return;
    }
    navigate(localizePath('/search'));
  };

  return (
    <div className={styles.homeContainer}>
      {/* Isolated Full-Screen Cinematic 4-Slide Hero Section */}
      <HeroCarousel>
          {/* Quick Search Bar */}
          <form onSubmit={handleQuickSearch} className={styles.searchBar}>
            <div className={styles.searchField}>
              <label htmlFor="home-search-city">{t('search_city', 'Destination')}</label>
              <select
                id="home-search-city"
                value={searchCity}
                onChange={e => setSearchCity(e.target.value)}
              >
                <option value="all">{t('search_all_cities', 'All Destinations')}</option>
                <option value="cairo">{t('search_city_cairo', 'Cairo & Giza')}</option>
                <option value="luxor">{t('search_city_luxor', 'Luxor')}</option>
                <option value="aswan">{t('search_city_aswan', 'Aswan')}</option>
                <option value="nile">{t('search_city_nile', 'Nile River')}</option>
                <option value="red sea">{t('search_city_red_sea', 'Red Sea')}</option>
              </select>
            </div>
            <div className={styles.searchDivider}></div>
            <div className={styles.searchField}>
              <label htmlFor="home-search-category">{t('search_category', 'Experience Type')}</label>
              <select
                id="home-search-category"
                value={searchCategory}
                onChange={e => setSearchCategory(e.target.value)}
              >
                <option value="all">{t('search_all_categories', 'All Experiences')}</option>
                <option value="private-tours">{t('search_cat_tours', 'Private Tours')}</option>
                <option value="packages">{t('search_cat_packages', 'Multi-Day Packages')}</option>
                <option value="cruises">{t('search_cat_cruises', 'Nile & Dahabiya')}</option>
              </select>
            </div>
            <div className={styles.searchDivider}></div>
            <div className={styles.searchField}>
              <label htmlFor="home-search-duration">{t('search_duration', 'Duration')}</label>
              <select
                id="home-search-duration"
                value={searchDuration}
                onChange={e => setSearchDuration(e.target.value)}
              >
                <option value="any">{t('search_any_duration', 'Any Duration')}</option>
                <option value="1">{t('search_dur_1', '1 Day')}</option>
                <option value="2-4">{t('search_dur_2_4', '2 - 4 Days')}</option>
                <option value="5-8">{t('search_dur_5_8', '5 - 8 Days')}</option>
                <option value="9+">{t('search_dur_9_plus', '9+ Days')}</option>
              </select>
            </div>
            <button type="submit" className={`${styles.searchBtn} btn btn-primary`}>
              {t('search_btn', 'Find Experiences')}
            </button>
          </form>
      </HeroCarousel>

      {/* Featured Destinations Section */}
      <section className={styles.section}>
        <Container size="standard">
          <Reveal>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeaderLeft}>
                <SectionHeading
                  overline={t('sec_destinations_overline', 'The Living Canvas')}
                  title={t('sec_destinations_title', 'Iconic Destinations')}
                  subtitle={t(
                    'sec_destinations_subtitle',
                    'From Giza’s timeless plateau to the tranquil turquoise bays of the Red Sea and Siwa.'
                  )}
                />
                <span className={styles.sectionGoldLine} aria-hidden="true" />
              </div>
              <Link to={localizePath('/destinations')} className={styles.viewAllLink}>
                <span>{t('sec_destinations_view_all', 'View All Destinations')}</span>
                <span className={styles.viewAllArrow} aria-hidden="true">→</span>
              </Link>
            </div>

            {loadingDestinations && featuredDestinations.length === 0 ? (
              <CardGridSkeleton count={3} columns={3} />
            ) : (
              <div className={styles.destinationsGrid}>
                {featuredDestinations.map(dest => (
                  <DestinationCard key={dest.id} destination={dest} variant="atlas" />
                ))}
              </div>
            )}
          </Reveal>
        </Container>
      </section>

      {/* Private Tours Section */}
      <section className={`${styles.section} ${styles.sectionAlt}`}>
        <Container size="standard">
          <Reveal>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeaderLeft}>
                <SectionHeading
                  overline={t('sec_tours_overline', 'Bespoke Journeys')}
                  title={t('sec_tours_title', 'Curated Private Tours')}
                  subtitle={t(
                    'sec_tours_subtitle',
                    'Private Egyptologist-led day excursions crafted for unhurried, insider access.'
                  )}
                />
                <span className={styles.sectionGoldLine} aria-hidden="true" />
              </div>
              <Link to={localizePath('/tours')} className={styles.viewAllLink}>
                <span>{t('sec_tours_view_all', 'View All Tours')}</span>
                <span className={styles.viewAllArrow} aria-hidden="true">→</span>
              </Link>
            </div>

            {loadingTours && featuredTours.length === 0 ? (
              <CardGridSkeleton count={4} columns={4} />
            ) : (
              <div className={styles.toursGrid}>
                {featuredTours.map(tour => (
                  <TourCard key={tour.id} tour={tour} />
                ))}
              </div>
            )}
          </Reveal>
        </Container>
      </section>

      {/* Signature Multi-Day Packages Section */}
      <section className={styles.section}>
        <Container size="standard">
          <Reveal>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeaderLeft}>
                <SectionHeading
                  overline={t('sec_packages_overline', 'Complete Expeditions')}
                  title={t('sec_packages_title', 'Signature Multi-Day Packages')}
                  subtitle={t(
                    'sec_packages_subtitle',
                    'Seamless end-to-end luxury circuits pairing five-star palaces, domestic flights, and Nile voyages.'
                  )}
                />
                <span className={styles.sectionGoldLine} aria-hidden="true" />
              </div>
              <Link to={localizePath('/packages')} className={styles.viewAllLink}>
                <span>{t('sec_packages_view_all', 'View All Packages')}</span>
                <span className={styles.viewAllArrow} aria-hidden="true">→</span>
              </Link>
            </div>

            {loadingPackages && featuredPackages.length === 0 ? (
              <CardGridSkeleton count={3} columns={3} />
            ) : (
              <div className={styles.packagesGrid}>
                {featuredPackages.map(pkg => (
                  <PackageCard key={pkg.id} pkg={pkg} />
                ))}
              </div>
            )}
          </Reveal>
        </Container>
      </section>

      {/* Nile Cruises Spotlight */}
      <section className={`${styles.section} ${styles.sectionAlt}`}>
        <Container size="standard">
          <Reveal>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeaderLeft}>
                <SectionHeading
                  overline={t('sec_cruises_overline', 'Sail in Royalty')}
                  title={t('sec_cruises_title', 'Nile & Dahabiya Cruises')}
                  subtitle={t(
                    'sec_cruises_subtitle',
                    'Intimate boutique Dahabiyas and five-star Nile cruisers gliding between Luxor and Aswan.'
                  )}
                />
                <span className={styles.sectionGoldLine} aria-hidden="true" />
              </div>
              <Link to={localizePath('/nile-cruises')} className={styles.viewAllLink}>
                <span>{t('sec_cruises_view_all', 'View All Cruises')}</span>
                <span className={styles.viewAllArrow} aria-hidden="true">→</span>
              </Link>
            </div>

            {loadingCruises && featuredCruises.length === 0 ? (
              <CardGridSkeleton count={3} columns={3} />
            ) : (
              <div className={styles.cruisesGrid}>
                {featuredCruises.map(cruise => (
                  <CruiseCard key={cruise.id} cruise={cruise} />
                ))}
              </div>
            )}
          </Reveal>
        </Container>
      </section>

      {/* Top Traveler Reviews (lazy-loaded below the fold) */}
      {topReviews && topReviews.length > 0 && (
        <section className={styles.section}>
          <Container size="standard">
            <Reveal>
              <Suspense fallback={null}>
                <ReviewsSection
                  reviews={topReviews}
                  title={t('sec_reviews_title', 'Top Traveler Reviews')}
                  subtitle={t(
                    'sec_reviews_subtitle',
                    'Authentic reflections from guests who explored Egypt with our private Egyptologists.'
                  )}
                />
              </Suspense>
            </Reveal>
          </Container>
        </section>
      )}

      {/* Animated Social Proof Stats Counter Strip */}
      <StatsCounterSection />

      {/* Upgraded Luxury "Why Travel With Vibes of Egypt" Showcase */}
      <section className={styles.whySection} aria-label={t('sec_why_title', 'Why Travel With Vibes of Egypt')}>
        <Container size="standard">
          <div className={styles.whyHeader}>
            <span className={styles.whyEyebrow}>
              {t('sec_why_overline', 'The Vibes of Egypt Standard')}
            </span>
            <h2 className={styles.whyHeading}>
              {t('sec_why_title', 'Why Travel With Vibes of Egypt')}
            </h2>
            <p className={styles.whySubtitle}>
              {t(
                'sec_why_subtitle',
                'Every private journey is orchestrated with Egyptian hospitality, academic depth, and effortless logistical precision.'
              )}
            </p>
            <span className={styles.whyGoldLine} aria-hidden="true" />
          </div>

          <div className={styles.whyGrid}>
            <article className={styles.whyCard}>
              <div className={styles.whyCardTop}>
                <span className={styles.whyIconCircle} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                    <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                  </svg>
                </span>
                <span className={styles.whyIndex}>01</span>
              </div>
              <h3 className={styles.whyCardTitle}>{t('why_card1_title', '24/7 Private Concierge')}</h3>
              <p className={styles.whyCardDesc}>
                {t(
                  'why_card1_desc',
                  'Dedicated WhatsApp & phone support from airport VIP meet-and-assist through every transfer, dining reservation, and departure.'
                )}
              </p>
            </article>

            <article className={styles.whyCard}>
              <div className={styles.whyCardTop}>
                <span className={styles.whyIconCircle} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21h18" />
                    <path d="M5 21V8l7-5 7 5v13" />
                    <path d="M9 21v-8h6v8" />
                    <path d="M9 10h6" />
                  </svg>
                </span>
                <span className={styles.whyIndex}>02</span>
              </div>
              <h3 className={styles.whyCardTitle}>{t('why_card2_title', 'Master Egyptologists')}</h3>
              <p className={styles.whyCardDesc}>
                {t(
                  'why_card2_desc',
                  'Licensed, university-trained historians offering private, unhurried access to Egypt’s pyramids, royal tombs, and living heritage.'
                )}
              </p>
            </article>

            <article className={styles.whyCard}>
              <div className={styles.whyCardTop}>
                <span className={styles.whyIconCircle} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9.5" />
                    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                  </svg>
                </span>
                <span className={styles.whyIndex}>03</span>
              </div>
              <h3 className={styles.whyCardTitle}>
                {t('why_card3_title', '100% Tailor-Made Itineraries')}
              </h3>
              <p className={styles.whyCardDesc}>
                {t(
                  'why_card3_desc',
                  'Handcrafted routes, 5-star landmark hotels, and private air-conditioned transfers designed around your pace and curiosities.'
                )}
              </p>
            </article>

            <article className={styles.whyCard}>
              <div className={styles.whyCardTop}>
                <span className={styles.whyIconCircle} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                </span>
                <span className={styles.whyIndex}>04</span>
              </div>
              <h3 className={styles.whyCardTitle}>
                {t('why_card4_title', 'Transparent & Flexible Booking')}
              </h3>
              <p className={styles.whyCardDesc}>
                {t(
                  'why_card4_desc',
                  'Clear all-inclusive pricing with zero hidden fees, instant confirmation, and flexible rescheduling for total peace of mind.'
                )}
              </p>
            </article>
          </div>
        </Container>
      </section>

      {/* The Vibes of Egypt Promise — 3-Pillar Editorial Showcase */}
      <WhyVibesSection />

      {/* Homepage-Only Prominent Accepted Payment Methods Section */}
      <section className={styles.homePaymentSection} aria-label={t('pay_heading', 'Secure & Flexible Payment Methods')}>
        <Container size="standard" className={styles.homePaymentInner}>
          <div className={styles.homePaymentHeader}>
            <span className={styles.homePaymentEyebrow}>
              {t('pay_overline', 'Global Payment Security')}
            </span>
            <h2 className={styles.homePaymentHeading}>
              {t('pay_heading', 'Secure & Flexible Payment Methods')}
            </h2>
            <p className={styles.homePaymentSubtitle}>
              {t('pay_subtitle', 'Encrypted international transactions with instant booking confirmation')}
            </p>
          </div>

          <div className={styles.homePaymentLogos}>
            <div className={styles.homePaymentLogoCard} title="Visa">
              <VisaLogo variant="light" className={styles.homePayLogoSvg} />
            </div>

            <div className={styles.homePaymentLogoCard} title="Mastercard">
              <MastercardLogo variant="light" className={styles.homePayLogoSvgTall} />
            </div>

            <div className={styles.homePaymentLogoCard} title="PayPal">
              <PayPalLogo variant="light" className={styles.homePayLogoSvg} />
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}

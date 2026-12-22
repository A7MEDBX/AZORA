import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import {
  fetchDestinations,
  fetchTours,
  fetchPackages,
  fetchCruises,
  fetchReviews
} from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, Button, SectionHeading, ReviewsSection, CardGridSkeleton } from '@/components/ui';
import { Reveal } from '@/components/ui/Reveal';
import { WhyVibesSection } from '@/components/home/WhyVibesSection';
import { StatsCounterSection } from '@/components/home/StatsCounterSection';
import { VisaLogo, MastercardLogo, PayPalLogo } from '@/components/ui/PaymentLogos';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  DestinationCard,
  TourCard,
  PackageCard,
  CruiseCard,
} from '@/components/cards';
import styles from './Home.module.css';

const HERO_SLIDES = [
  {
    id: 'tours',
    labelKey: 'hero_slide1_label',
    labelDefault: 'Iconic Tours',
    headlineKey: 'hero_slide1_headline',
    headlineDefault: 'Discover the Timeless Wonders of Egypt',
    subtextKey: 'hero_slide1_subtext',
    subtextDefault:
      'Private Egyptologist-led tours through Cairo’s Great Pyramids, ancient Luxor temples, and hidden royal tombs.',
    image:
      'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1600&q=80&fm=webp',
  },
  {
    id: 'packages',
    labelKey: 'hero_slide2_label',
    labelDefault: 'Luxury Packages',
    headlineKey: 'hero_slide2_headline',
    headlineDefault: 'Tailor-Made Egypt Travel Packages',
    subtextKey: 'hero_slide2_subtext',
    subtextDefault:
      'Seamlessly curated multi-day itineraries combining 5-star stays, private transfers, and iconic landmarks.',
    image:
      'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=1600&q=80&fm=webp',
  },
  {
    id: 'cruises',
    labelKey: 'hero_slide3_label',
    labelDefault: 'Nile Cruises',
    headlineKey: 'hero_slide3_headline',
    headlineDefault: 'Sail the Legendary Nile in Pure Elegance',
    subtextKey: 'hero_slide3_subtext',
    subtextDefault:
      'Unwind aboard luxury Nile cruisers and private Dahabiyas between Luxor and Aswan.',
    image:
      'https://images.unsplash.com/photo-1572252009286-268acec5ca0a?auto=format&fit=crop&w=1600&q=80&fm=webp',
  },
  {
    id: 'experiences',
    labelKey: 'hero_slide4_label',
    labelDefault: 'Unique Experiences',
    headlineKey: 'hero_slide4_headline',
    headlineDefault: 'Unforgettable Egyptian Experiences',
    subtextKey: 'hero_slide4_subtext',
    subtextDefault:
      'From sunrise hot air balloons over Luxor to Red Sea diving and starry desert safaris.',
    image:
      'https://images.unsplash.com/photo-1539768942893-daf53e448371?auto=format&fit=crop&w=1600&q=80&fm=webp',
  },
];

export default function HomePage() {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState(0);
  const [mountedSlides, setMountedSlides] = useState<number[]>([0]);

  useEffect(() => {
    const nextIdx = (activeSlide + 1) % HERO_SLIDES.length;
    const preloadTimer = window.setTimeout(() => {
      setMountedSlides((prev) => (prev.includes(nextIdx) ? prev : [...prev, nextIdx]));
    }, 4500);
    return () => window.clearTimeout(preloadTimer);
  }, [activeSlide]);

  useEffect(() => {
    setMountedSlides((prev) => (prev.includes(activeSlide) ? prev : [...prev, activeSlide]));
  }, [activeSlide]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[activeSlide];

  usePageMeta({
    title: t('hero_badge', 'Curated Egyptian Luxury'),
    description: t(
      'hero_subtitle',
      'Experience the timeless majesty of Egypt with bespoke private tours, luxury Nile Dahabiya charters, and curated cultural expeditions.'
    ),
  });

  const [searchCity, setSearchCity] = useState('all');
  const [searchCategory, setSearchCategory] = useState('all');
  const [searchDuration, setSearchDuration] = useState('any');

  const { data: destinations, isLoading: loadingDestinations } = useAsyncData(
    () => fetchDestinations(language),
    [language],
    []
  );
  const { data: tours, isLoading: loadingTours } = useAsyncData(
    () => fetchTours({ lang: language }),
    [language],
    []
  );
  const { data: packages, isLoading: loadingPackages } = useAsyncData(
    () => fetchPackages({ lang: language }),
    [language],
    []
  );
  const { data: cruises, isLoading: loadingCruises } = useAsyncData(
    () => fetchCruises({ lang: language }),
    [language],
    []
  );
  const { data: topReviews } = useAsyncData(
    () => fetchReviews({ limit: 6, lang: language }),
    [language],
    []
  );

  const featuredDestinations = (destinations || []).slice(0, 6);
  const featuredTours = (tours || []).slice(0, 4);
  const featuredPackages = (packages || []).slice(0, 3);
  const featuredCruises = (cruises || []).slice(0, 3);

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
      navigate(`/search?${qs}`);
      return;
    }
    navigate('/search');
  };

  return (
    <div className={styles.homeContainer}>
      {/* Full-Screen Cinematic 4-Slide Hero Section */}
      <section className={styles.heroSection}>
        <div className={styles.heroSlidesTrack} aria-hidden="true">
          {HERO_SLIDES.map((slide, idx) =>
            mountedSlides.includes(idx) ? (
              <img
                key={slide.id}
                src={slide.image}
                alt=""
                className={`${styles.heroSlideBg} ${idx === activeSlide ? styles.heroSlideBgActive : ''
                  }`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                fetchPriority={idx === 0 ? 'high' : 'low'}
                decoding={idx === 0 ? 'sync' : 'async'}
              />
            ) : null
          )}
        </div>
        <div className={styles.heroOverlay} />

        <Container size="standard" className={styles.heroContent}>
          <div key={currentSlide.id} className={styles.heroCopyBlock}>
            <div className={styles.heroBadge}>
              <span className={styles.goldDot} />
              <span>{t(currentSlide.labelKey, currentSlide.labelDefault)}</span>
            </div>
            <h1 className={styles.heroTitle}>
              {t(currentSlide.headlineKey, currentSlide.headlineDefault)}
            </h1>
            <p className={styles.heroSubtitle}>
              {t(currentSlide.subtextKey, currentSlide.subtextDefault)}
            </p>
          </div>

          <div className={styles.heroCtaGroup}>
            <Button to="/filter" variant="primary" size="lg">
              {t('btn_filter_trips', 'Filter Trips')}
            </Button>
            <Button to="/packages" variant="secondary" size="lg">
              {t('btn_explore_packages', 'Explore Packages')}
            </Button>
            <Button to="/tours" variant="secondary" size="lg">
              {t('btn_explore_tours', 'Explore Tours')}
            </Button>
          </div>

          {/* Subtle Modern Slide Progress Indicators */}
          <div className={styles.heroSlideIndicators} role="tablist" aria-label="Hero showcase slides">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={idx === activeSlide}
                onClick={() => setActiveSlide(idx)}
                className={`${styles.slideIndicatorBtn} ${idx === activeSlide ? styles.slideIndicatorActive : ''
                  }`}
              >
                <span className={styles.slideIndicatorLabel}>
                  {t(slide.labelKey, slide.labelDefault)}
                </span>
                <span className={styles.slideIndicatorTrack}>
                  <span key={`${slide.id}-${activeSlide}`} className={styles.slideIndicatorBar} />
                </span>
              </button>
            ))}
          </div>

          {/* Quick Search Bar */}
          <form onSubmit={handleQuickSearch} className={styles.searchBar}>
            <div className={styles.searchField}>
              <label>{t('search_city', 'Destination')}</label>
              <select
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
              <label>{t('search_category', 'Experience Type')}</label>
              <select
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
              <label>{t('search_duration', 'Duration')}</label>
              <select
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
        </Container>
      </section>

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
              <Link to="/destinations" className={styles.viewAllLink}>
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
              <Link to="/tours" className={styles.viewAllLink}>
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
              <Link to="/packages" className={styles.viewAllLink}>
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
              <Link to="/nile-cruises" className={styles.viewAllLink}>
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

      {/* Top Traveler Reviews */}
      {topReviews && topReviews.length > 0 && (
        <section className={styles.section}>
          <Container size="standard">
            <Reveal>
              <ReviewsSection
                reviews={topReviews}
                title={t('sec_reviews_title', 'Top Traveler Reviews')}
                subtitle={t(
                  'sec_reviews_subtitle',
                  'Authentic reflections from guests who explored Egypt with our private Egyptologists.'
                )}
              />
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

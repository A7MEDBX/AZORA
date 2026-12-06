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
    label: 'Iconic Tours',
    headline: 'Discover the Timeless Wonders of Egypt',
    subtext:
      'Private Egyptologist-led tours through Cairo’s Great Pyramids, ancient Luxor temples, and hidden royal tombs.',
    image:
      'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1920&q=85&fm=webp',
  },
  {
    id: 'packages',
    label: 'Luxury Packages',
    headline: 'Tailor-Made Egypt Travel Packages',
    subtext:
      'Seamlessly curated multi-day itineraries combining 5-star stays, private transfers, and iconic landmarks.',
    image:
      'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=1920&q=85&fm=webp',
  },
  {
    id: 'cruises',
    label: 'Nile Cruises',
    headline: 'Sail the Legendary Nile in Pure Elegance',
    subtext:
      'Unwind aboard luxury Nile cruisers and private Dahabiyas between Luxor and Aswan.',
    image:
      'https://images.unsplash.com/photo-1572252009286-268acec5ca0a?auto=format&fit=crop&w=1920&q=85&fm=webp',
  },
  {
    id: 'experiences',
    label: 'Unique Experiences',
    headline: 'Unforgettable Egyptian Experiences',
    subtext:
      'From sunrise hot air balloons over Luxor to Red Sea diving and starry desert safaris.',
    image:
      'https://images.unsplash.com/photo-1539768942893-daf53e448371?auto=format&fit=crop&w=1920&q=85&fm=webp',
  },
];

export default function HomePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[activeSlide];

  usePageMeta({
    title: 'Curated Luxury Travel & Private Tours',
    description:
      'Experience the timeless majesty of Egypt with bespoke private tours, luxury Nile Dahabiya charters, and curated cultural expeditions.'
  });

  const [searchCity, setSearchCity] = useState('all');
  const [searchCategory, setSearchCategory] = useState('all');
  const [searchDuration, setSearchDuration] = useState('any');

  const { data: destinations, isLoading: loadingDestinations } = useAsyncData(
    fetchDestinations,
    [],
    []
  );
  const { data: tours, isLoading: loadingTours } = useAsyncData(() => fetchTours(), [], []);
  const { data: packages, isLoading: loadingPackages } = useAsyncData(() => fetchPackages(), [], []);
  const { data: cruises, isLoading: loadingCruises } = useAsyncData(() => fetchCruises(), [], []);
  const { data: topReviews } = useAsyncData(() => fetchReviews({ limit: 6 }), [], []);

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
          {HERO_SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              className={`${styles.heroSlideBg} ${
                idx === activeSlide ? styles.heroSlideBgActive : ''
              }`}
              style={{ backgroundImage: `url(${slide.image})` }}
            />
          ))}
        </div>
        <div className={styles.heroOverlay} />

        <Container size="standard" className={styles.heroContent}>
          <div key={currentSlide.id} className={styles.heroCopyBlock}>
            <div className={styles.heroBadge}>
              <span className={styles.goldDot} />
              <span>{currentSlide.label}</span>
            </div>
            <h1 className={styles.heroTitle}>{currentSlide.headline}</h1>
            <p className={styles.heroSubtitle}>{currentSlide.subtext}</p>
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
                className={`${styles.slideIndicatorBtn} ${
                  idx === activeSlide ? styles.slideIndicatorActive : ''
                }`}
              >
                <span className={styles.slideIndicatorLabel}>{slide.label}</span>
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
                <option value="cairo">Cairo & Giza</option>
                <option value="luxor">Luxor</option>
                <option value="aswan">Aswan</option>
                <option value="nile">Nile River</option>
                <option value="red sea">Red Sea</option>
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
                <option value="private-tours">Private Tours</option>
                <option value="packages">Multi-Day Packages</option>
                <option value="cruises">Nile & Dahabiya</option>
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
                <option value="1">1 Day</option>
                <option value="2-4">2 - 4 Days</option>
                <option value="5-8">5 - 8 Days</option>
                <option value="9+">9+ Days</option>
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
          <div className={styles.sectionHeader}>
            <SectionHeading
              overline="The Living Canvas"
              title={t('sec_destinations_title', 'Iconic Destinations')}
            />
            <Link to="/destinations" className={styles.viewAllLink}>
              View All Destinations →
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
        </Container>
      </section>

      {/* Private Tours Section */}
      <section className={`${styles.section} ${styles.sectionAlt}`}>
        <Container size="standard">
          <div className={styles.sectionHeader}>
            <SectionHeading
              overline="Handcrafted Itineraries"
              title={t('sec_tours_title', 'Curated Private Tours')}
            />
            <Link to="/tours" className={styles.viewAllLink}>
              View All Tours →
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
        </Container>
      </section>

      {/* Signature Multi-Day Packages Section */}
      <section className={styles.section}>
        <Container size="standard">
          <div className={styles.sectionHeader}>
            <SectionHeading
              overline="Complete Expeditions"
              title="Signature Multi-Day Packages"
            />
            <Link to="/packages" className={styles.viewAllLink}>
              View All Packages →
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
        </Container>
      </section>

      {/* Nile Cruises Spotlight */}
      <section className={`${styles.section} ${styles.sectionAlt}`}>
        <Container size="standard">
          <div className={styles.sectionHeader}>
            <SectionHeading
              overline="Sail in Royalty"
              title={t('sec_cruises_title', 'Nile & Dahabiya Cruises')}
            />
            <Link to="/nile-cruises" className={styles.viewAllLink}>
              View All Cruises →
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
        </Container>
      </section>

      {/* Top Traveler Reviews */}
      {topReviews && topReviews.length > 0 && (
        <section className={styles.section}>
          <Container size="standard">
            <ReviewsSection
              reviews={topReviews}
              title="Top Traveler Reviews"
              subtitle="Authentic reflections from guests who explored Egypt with our private Egyptologists."
            />
          </Container>
        </section>
      )}
    </div>
  );
}

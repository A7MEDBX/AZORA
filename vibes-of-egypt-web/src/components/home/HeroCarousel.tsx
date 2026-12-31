import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import styles from '@/pages/Home.module.css';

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

interface HeroCarouselProps {
  children: React.ReactNode;
}

/**
 * Isolated Hero Carousel component so the 6.5s auto-advance timer never
 * re-renders below-the-fold HomePage grids, reviews, or sections.
 * Also defers secondary slide image mounts until after initial load so
 * Slide 2 never competes with the LCP Hero image on slow mobile connections.
 */
export const HeroCarousel: React.FC<HeroCarouselProps> = ({ children }) => {
  const { t } = useLanguage();
  const [activeSlide, setActiveSlide] = useState(0);
  const [hasInteractedOrAdvanced, setHasInteractedOrAdvanced] = useState(false);
  const [mountedSlides, setMountedSlides] = useState<number[]>([0]);

  useEffect(() => {
    const nextIdx = (activeSlide + 1) % HERO_SLIDES.length;
    let preloadTimer = 0;

    const schedulePreload = () => {
      preloadTimer = window.setTimeout(() => {
        if (document.visibilityState === 'visible') {
          setMountedSlides((prev) => (prev.includes(nextIdx) ? prev : [...prev, nextIdx]));
        }
      }, 5500);
    };

    if (document.readyState === 'complete') {
      schedulePreload();
    } else {
      window.addEventListener('load', schedulePreload, { once: true });
    }

    return () => {
      window.removeEventListener('load', schedulePreload);
      if (preloadTimer) window.clearTimeout(preloadTimer);
    };
  }, [activeSlide]);

  useEffect(() => {
    setMountedSlides((prev) => (prev.includes(activeSlide) ? prev : [...prev, activeSlide]));
  }, [activeSlide]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setHasInteractedOrAdvanced(true);
        setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[activeSlide];

  return (
    <section className={styles.heroSection}>
      <div className={styles.heroSlidesTrack} aria-hidden="true">
        {HERO_SLIDES.map((slide, idx) =>
          mountedSlides.includes(idx) ? (
            <img
              key={slide.id}
              {...buildResponsiveImageProps(slide.image, 'hero')}
              width={1440}
              height={810}
              alt=""
              className={`${styles.heroSlideBg} ${
                idx === activeSlide ? styles.heroSlideBgActive : ''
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
        <div
          key={currentSlide.id}
          className={`${styles.heroCopyBlock} ${
            hasInteractedOrAdvanced ? styles.heroCopyAnimated : ''
          }`}
        >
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

        <div className={styles.heroSlideIndicators} role="tablist" aria-label="Hero showcase slides">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === activeSlide}
              aria-label={t(slide.labelKey, slide.labelDefault)}
              onClick={() => {
                setHasInteractedOrAdvanced(true);
                setActiveSlide(idx);
              }}
              className={`${styles.slideIndicatorBtn} ${
                idx === activeSlide ? styles.slideIndicatorActive : ''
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

        {children}
      </Container>
    </section>
  );
};

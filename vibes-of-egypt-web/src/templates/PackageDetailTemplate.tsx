import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Container,
  Breadcrumbs,
  ImageGallery,
  LinkedDestinationsSection,
} from '@/components/ui';
import { ReviewsSection } from '@/components/ui/ReviewsSection';
import { PageHero } from '@/components/common/PageHero';
import { MobileStickyBookingBar } from '@/components/common/MobileStickyBookingBar';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { useLanguage } from '@/context/LanguageContext';
import { buildPackageGraph } from '@/utils/structuredData';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import type { PackageDetailTemplateProps } from './types';
import styles from './PackageDetailTemplate.module.css';

export const PackageDetailTemplate: React.FC<PackageDetailTemplateProps> = ({
  packageData,
  reviews = [],
}) => {
  const { language, t, localizePath } = useLanguage();
  const verifiedReviewCount =
    reviews.length > 0
      ? reviews.length
      : packageData.reviewsCount && packageData.reviewsCount > 0
      ? packageData.reviewsCount
      : 0;
  const displayTitle = getLocalizedValue(packageData, 'title', language);
  const displayOverview = getLocalizedValue(packageData, 'overview', language);
  const displayDescription = getLocalizedValue(packageData, 'description', language);
  const displayCategory = getLocalizedValue(packageData, 'category', language);
  const displayDuration =
    getLocalizedValue(packageData, 'duration', language) ||
    `${packageData.durationDays} ${t('days', 'Days')} / ${packageData.durationNights} ${t('nights', 'Nights')}`;
  const displayBadge = getLocalizedValue(packageData, 'badge', language);
  const displayDiscount = getLocalizedValue(packageData, 'discount', language);
  const displayRoute = getLocalizedValue(packageData, 'route', language);
  const displayHotels = getLocalizedValue(packageData, 'hotels', language);

  const metaDesc = displayOverview || displayDescription;
  usePageMeta({
    title:
      displayTitle.length > 52
        ? displayTitle
        : `${displayTitle} — ${t('nav_packages', 'Tour Packages')}`,
    description: metaDesc,
    image: packageData.image,
  });

  const highlightsList = getLocalizedList(packageData, 'highlights', language);
  const dailyItinerary = packageData.dailyItinerary || packageData.itinerary || [];

  const packageSchema = useMemo(
    () =>
      buildPackageGraph({
        pkg: packageData,
        title: displayTitle,
        description: metaDesc,
        category: displayCategory,
        lang: language,
        homeLabel: t('nav_home', 'Home'),
        packagesLabel: t('nav_packages', 'Tour Packages'),
        itinerarySteps: dailyItinerary.map((day) => ({
          name: getLocalizedValue(day, 'title', language) || day.title,
          description: getLocalizedValue(day, 'desc', language) || day.desc,
        })),
      }),
    [packageData, displayTitle, metaDesc, displayCategory, language, t, dailyItinerary]
  );
  useJsonLd('detail-schema', packageSchema);
  const inclusionsList = getLocalizedList(packageData, 'inclusions', language);
  const exclusionsList = getLocalizedList(packageData, 'exclusions', language);
  const gallery = Array.from(
    new Set(
      [
        ...(Array.isArray(packageData.images) ? packageData.images : []),
        ...(Array.isArray(packageData.gallery) ? packageData.gallery : []),
        packageData.image,
      ].filter((url): url is string => Boolean(url && url.trim()))
    )
  );

  return (
    <div className={styles.pageWrap}>
      {/* Hero Header */}
      <PageHero
        variant="detail"
        align="start"
        imageUrl={packageData.image}
        imageAlt={displayTitle}
        title={displayTitle}
        breadcrumbs={
          <>
            <Breadcrumbs
              items={[
                { label: t('nav_packages', 'Tour Packages'), path: '/packages' },
                { label: displayCategory, path: '/packages' },
                { label: displayTitle }
              ]}
            />
            <div className={styles.metaBadges}>
              <span className={styles.durationBadge}>⏳ {displayDuration}</span>
              {displayBadge && <span className={styles.badge}>{displayBadge}</span>}
              {displayDiscount && (
                <span
                  style={{
                    background: 'linear-gradient(135deg, #b91c1c, #dc2626)',
                    color: '#fff',
                    padding: '0.35rem 0.85rem',
                    borderRadius: '9999px',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  {displayDiscount}
                </span>
              )}
              {packageData.rating ? (
                <span className={styles.ratingBadge}>
                  ⭐ {packageData.rating}
                  {verifiedReviewCount > 0
                    ? ` (${verifiedReviewCount} ${t('detail_verified_reviews_word', 'verified reviews')})`
                    : ''}
                </span>
              ) : null}
            </div>
          </>
        }
      >
        <p className={styles.routeText}>📍 {displayRoute}</p>
      </PageHero>

      {/* Main Content Layout */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.layout}>
            {/* Left Column: Details & Master Timeline */}
            <div className={styles.mainCol}>
              <div className={styles.card}>
                <h2 className={styles.cardHeading}>
                  {t('detail_expedition_overview', 'Expedition Overview')}
                </h2>
                <p className={styles.overviewText}>{displayDescription}</p>

                {highlightsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_master_highlights', 'Master Itinerary Highlights')}
                    </h3>
                    <div className={styles.highlightsGrid}>
                      {highlightsList.map((highlight, index) => (
                        <div key={index} className={styles.highlightItem}>
                          <span className={styles.goldStar}>★</span>
                          <span>{highlight}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Linked Destinations */}
                <LinkedDestinationsSection
                  destinations={packageData.destinationDetails}
                  fallbackNames={packageData.destinationsCovered || packageData.destinations}
                  title={t('linked_destinations_covered', 'Destinations Covered')}
                />

                {/* Gallery */}
                {gallery.length > 0 && (
                  <div className={styles.gallerySection}>
                    <h3 className={styles.subHeading}>
                      {t('detail_journey_gallery', 'Journey Gallery')}
                    </h3>
                    <ImageGallery images={gallery} alt={displayTitle} />
                  </div>
                )}

                {/* Day-by-Day Timeline */}
                {dailyItinerary.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_day_by_day', 'Day-by-Day Program')}
                    </h3>
                    <div className={styles.timeline}>
                      {dailyItinerary.map((step, idx) => {
                        const dayTitle = getLocalizedValue(step, 'title', language);
                        const dayDesc = getLocalizedValue(step, 'desc', language);
                        const dayMeals = getLocalizedValue(step, 'meals', language);
                        const dayAccom = getLocalizedValue(step, 'accommodation', language);
                        const stepDestName = step.destination
                          ? getLocalizedValue(step.destination, 'name', language)
                          : '';
                        const dayNumber = step.day || idx + 1;
                        return (
                          <div key={idx} className={styles.dayCard}>
                            <div className={styles.dayHeader}>
                              <span className={styles.dayBadge}>
                                {t('detail_day_label', 'Day')} {dayNumber}
                              </span>
                              <h4 className={styles.dayTitle}>{dayTitle}</h4>
                            </div>
                            {step.image && (
                              <div style={{ margin: '0.85rem 0', borderRadius: '0.65rem', overflow: 'hidden' }}>
                                <img
                                  {...buildResponsiveImageProps(step.image, 'itinerary')}
                                  alt={`${t('detail_day_label', 'Day')} ${dayNumber}: ${dayTitle}`}
                                  loading="lazy"
                                  decoding="async"
                                  style={{
                                    width: '100%',
                                    maxHeight: '280px',
                                    objectFit: 'cover',
                                    display: 'block',
                                  }}
                                />
                              </div>
                            )}
                            <p className={styles.dayDesc}>{dayDesc}</p>
                            {(dayMeals || dayAccom || step.destination) && (
                              <div className={styles.dayMeta}>
                                {step.destination && (
                                  <Link
                                    to={localizePath(`/destinations/${step.destination.slug}`)}
                                    style={{
                                      color: 'var(--color-egyptian-gold-text)',
                                      fontWeight: 600,
                                      textDecoration: 'none',
                                    }}
                                  >
                                    📍 {stepDestName}
                                  </Link>
                                )}
                                {dayMeals && (
                                  <span>
                                    🍽️ {t('detail_meals_label', 'Meals:')} {dayMeals}
                                  </span>
                                )}
                                {dayAccom && (
                                  <span>
                                    🏨 {t('detail_stay_label', 'Stay:')} {dayAccom}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Inclusions */}
                {inclusionsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_comprehensive_inclusions', 'Comprehensive Inclusions')}
                    </h3>
                    <div className={styles.inclusionsList}>
                      {inclusionsList.map((item, index) => (
                        <div key={index} className={styles.inclusionItem}>
                          <span className={styles.goldStar}>✓</span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Exclusions */}
                {exclusionsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_package_exclusions', 'Package Exclusions')}
                    </h3>
                    <div className={styles.inclusionsList}>
                      {exclusionsList.map((item, index) => (
                        <div key={index} className={styles.exclusionItem}>
                          <span className={styles.crossIcon}>✕</span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Reviews */}
                <ReviewsSection
                  reviews={reviews}
                  title={t('detail_reviews_package', 'Traveler Reviews for This Package')}
                  compact
                />
              </div>
            </div>

            {/* Right Column: Quotation Request Widget */}
            <aside className={styles.sidebarCol}>
              <div className={styles.bookingCard}>
                <div className={styles.priceRow}>
                  <div>
                    <span className={styles.priceFrom}>{t('starting_from', 'Starting from')}</span>
                    {displayDiscount && (
                      <span
                        style={{
                          display: 'inline-block',
                          marginLeft: '0.5rem',
                          padding: '0.15rem 0.55rem',
                          borderRadius: '9999px',
                          background: 'rgba(220, 38, 38, 0.28)',
                          color: '#fecaca',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                        }}
                      >
                        {displayDiscount}
                      </span>
                    )}
                    <div>
                      {packageData.originalPrice && packageData.originalPrice > packageData.price && (
                        <span
                          style={{
                            textDecoration: 'line-through',
                            color: 'var(--color-gray-300)',
                            fontSize: '1rem',
                            marginRight: '0.5rem',
                          }}
                        >
                          ${packageData.originalPrice}
                        </span>
                      )}
                      <span className={styles.priceVal}>${packageData.price}</span>
                      <span className={styles.pricePer}> {t('per_person_slash', '/ person')}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.featuresList}>
                  <div className={styles.featureItem}>
                    <span className={styles.featureIcon}>🏛️</span>
                    <div>
                      <span className={styles.featureTitle}>
                        {t('detail_accredited_guidance', 'Accredited Guidance')}
                      </span>
                      <span className={styles.featureSubtitle}>
                        {t('detail_accredited_guidance_sub', 'Private Egyptologist on every tour')}
                      </span>
                    </div>
                  </div>

                  <div className={styles.featureItem}>
                    <span className={styles.featureIcon}>🏨</span>
                    <div>
                      <span className={styles.featureTitle}>
                        {t('detail_curated_hotels', 'Curated Luxury Hotels')}
                      </span>
                      <span className={styles.featureSubtitle}>{displayHotels}</span>
                    </div>
                  </div>

                  <div className={styles.featureItem}>
                    <span className={styles.featureIcon}>✈️</span>
                    <div>
                      <span className={styles.featureTitle}>
                        {t('detail_domestic_flights', 'Domestic Flights Included')}
                      </span>
                      <span className={styles.featureSubtitle}>
                        {t('detail_domestic_flights_sub', 'Seamless private airport transfers')}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  to={localizePath(`/plan-your-trip?type=package&slug=${encodeURIComponent(packageData.slug || packageData.id)}`)}
                  className={styles.quoteBtn}
                >
                  {t('detail_request_quotation', 'Request Bespoke Quotation')}
                </Link>

                <p className={styles.customNote}>
                  ✦ {t('detail_customizable_note', '100% customizable. You can adjust duration, hotel tiers, and route pacing to your exact preferences.')}{' '}
                  <Link
                    to={localizePath('/cancellation-policy')}
                    style={{ color: 'var(--color-egyptian-gold-light)', textDecoration: 'underline', fontWeight: 600 }}
                  >
                    {t('footer_cancellation', 'Cancellation Policy')}
                  </Link>
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      <MobileStickyBookingBar
        overline={t('starting_from', 'Starting from')}
        price={packageData.price}
        priceUnit={t('per_person_slash', '/ person')}
        ctaLabel={t('detail_request_quotation', 'Request Quotation')}
        ctaTo={`/plan-your-trip?type=package&slug=${encodeURIComponent(packageData.slug || packageData.id)}`}
      />
    </div>
  );
};

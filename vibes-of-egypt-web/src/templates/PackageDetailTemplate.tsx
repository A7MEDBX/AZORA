import React from 'react';
import { Link } from 'react-router-dom';
import {
  Container,
  Breadcrumbs,
  ImageGallery,
  LinkedDestinationsSection,
  ReviewsSection,
} from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import type { PackageDetailTemplateProps } from './types';
import styles from './PackageDetailTemplate.module.css';

export const PackageDetailTemplate: React.FC<PackageDetailTemplateProps> = ({
  packageData,
  reviews = [],
}) => {
  const { language } = useLanguage();
  const displayTitle = getLocalizedValue(packageData, 'title', language);
  const displayOverview = getLocalizedValue(packageData, 'overview', language);
  const displayDescription = getLocalizedValue(packageData, 'description', language);

  usePageMeta({
    title: `${displayTitle} — Luxury Package`,
    description: displayOverview || displayDescription,
    image: packageData.image
  });

  const highlightsList = getLocalizedList(packageData, 'highlights', language);
  const dailyItinerary = packageData.dailyItinerary || packageData.itinerary || [];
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
                { label: 'Packages', path: '/packages' },
                { label: packageData.category, path: '/packages' },
                { label: displayTitle }
              ]}
            />
            <div className={styles.metaBadges}>
              <span className={styles.durationBadge}>
                ⏳ {packageData.duration || `${packageData.durationDays} Days / ${packageData.durationNights} Nights`}
              </span>
              {packageData.badge && <span className={styles.badge}>{packageData.badge}</span>}
              {packageData.discount && (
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
                  {packageData.discount}
                </span>
              )}
              <span className={styles.ratingBadge}>
                ⭐ {packageData.rating} ({packageData.reviewsCount || 420} verified reviews)
              </span>
            </div>
          </>
        }
      >
        <p className={styles.routeText}>📍 {packageData.route}</p>
      </PageHero>

      {/* Main Content Layout */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.layout}>
            {/* Left Column: Details & Master Timeline */}
            <div className={styles.mainCol}>
              <div className={styles.card}>
                <h2 className={styles.cardHeading}>Expedition Overview</h2>
                <p className={styles.overviewText}>{displayDescription}</p>

                {highlightsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>Master Itinerary Highlights</h3>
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
                  title="Destinations Covered"
                />

                {/* Gallery */}
                {gallery.length > 0 && (
                  <div className={styles.gallerySection}>
                    <h3 className={styles.subHeading}>Journey Gallery</h3>
                    <ImageGallery images={gallery} alt={packageData.title} />
                  </div>
                )}

                {/* Day-by-Day Timeline */}
                {dailyItinerary.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>Day-by-Day Program</h3>
                    <div className={styles.timeline}>
                      {dailyItinerary.map((step, idx) => {
                        const dayTitle = getLocalizedValue(step, 'title', language);
                        const dayDesc = getLocalizedValue(step, 'desc', language);
                        const dayMeals = getLocalizedValue(step, 'meals', language);
                        const dayAccom = getLocalizedValue(step, 'accommodation', language);
                        return (
                        <div key={idx} className={styles.dayCard}>
                          <div className={styles.dayHeader}>
                            <span className={styles.dayBadge}>Day {step.day || idx + 1}</span>
                            <h4 className={styles.dayTitle}>{dayTitle}</h4>
                          </div>
                          {step.image && (
                            <div style={{ margin: '0.85rem 0', borderRadius: '0.65rem', overflow: 'hidden' }}>
                              <img
                                src={step.image}
                                alt={`Day ${step.day || idx + 1}: ${dayTitle}`}
                                loading="lazy"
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
                                  to={`/destinations/${step.destination.slug}`}
                                  style={{
                                    color: 'var(--color-egyptian-gold)',
                                    fontWeight: 600,
                                    textDecoration: 'none',
                                  }}
                                >
                                  📍 {step.destination.name}
                                </Link>
                              )}
                              {dayMeals && <span>🍽️ Meals: {dayMeals}</span>}
                              {dayAccom && <span>🏨 Stay: {dayAccom}</span>}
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
                    <h3 className={styles.subHeading}>Comprehensive Inclusions</h3>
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
                    <h3 className={styles.subHeading}>Package Exclusions</h3>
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
                  title="Traveler Reviews for This Package"
                  compact
                />
              </div>
            </div>

            {/* Right Column: Quotation Request Widget */}
            <aside className={styles.sidebarCol}>
              <div className={styles.bookingCard}>
                <div className={styles.priceRow}>
                  <div>
                    <span className={styles.priceFrom}>Starting from</span>
                    {packageData.discount && (
                      <span
                        style={{
                          display: 'inline-block',
                          marginLeft: '0.5rem',
                          padding: '0.15rem 0.55rem',
                          borderRadius: '9999px',
                          background: 'rgba(220, 38, 38, 0.12)',
                          color: '#b91c1c',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                        }}
                      >
                        {packageData.discount}
                      </span>
                    )}
                    <div>
                      {packageData.originalPrice && packageData.originalPrice > packageData.price && (
                        <span
                          style={{
                            textDecoration: 'line-through',
                            color: 'var(--color-gray-400)',
                            fontSize: '1rem',
                            marginRight: '0.5rem',
                          }}
                        >
                          ${packageData.originalPrice}
                        </span>
                      )}
                      <span className={styles.priceVal}>${packageData.price}</span>
                      <span className={styles.pricePer}> / person</span>
                    </div>
                  </div>
                </div>

                <div className={styles.featuresList}>
                  <div className={styles.featureItem}>
                    <span className={styles.featureIcon}>🏛️</span>
                    <div>
                      <span className={styles.featureTitle}>Accredited Guidance</span>
                      <span className={styles.featureSubtitle}>Private Egyptologist on every tour</span>
                    </div>
                  </div>

                  <div className={styles.featureItem}>
                    <span className={styles.featureIcon}>🏨</span>
                    <div>
                      <span className={styles.featureTitle}>Curated Luxury Hotels</span>
                      <span className={styles.featureSubtitle}>{packageData.hotels}</span>
                    </div>
                  </div>

                  <div className={styles.featureItem}>
                    <span className={styles.featureIcon}>✈️</span>
                    <div>
                      <span className={styles.featureTitle}>Domestic Flights Included</span>
                      <span className={styles.featureSubtitle}>Seamless private airport transfers</span>
                    </div>
                  </div>
                </div>

                <Link
                  to={`/plan-your-trip?type=package&slug=${encodeURIComponent(packageData.slug || packageData.id)}`}
                  className={styles.quoteBtn}
                >
                  Request Bespoke Quotation
                </Link>

                <p className={styles.customNote}>
                  ✦ 100% customizable. You can adjust duration, hotel tiers, and route pacing to your exact preferences.
                </p>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </div>
  );
};

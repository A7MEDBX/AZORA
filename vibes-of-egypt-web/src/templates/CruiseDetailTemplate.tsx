import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Container, Breadcrumbs, ImageGallery } from '@/components/ui';
import { ReviewsSection } from '@/components/ui/ReviewsSection';
import { PageHero } from '@/components/common/PageHero';
import { MobileStickyBookingBar } from '@/components/common/MobileStickyBookingBar';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { useLanguage } from '@/context/LanguageContext';
import { buildCruiseGraph } from '@/utils/structuredData';
import {
  getLocalizedList,
  getLocalizedTransField,
  getLocalizedTransList,
  getLocalizedValue,
} from '@/utils/localize';
import type { CruiseDetailTemplateProps } from './types';
import styles from './CruiseDetailTemplate.module.css';

export const CruiseDetailTemplate: React.FC<CruiseDetailTemplateProps> = ({
  cruise,
  reviews = [],
}) => {
  const { language, t } = useLanguage();
  const verifiedReviewCount =
    reviews.length > 0
      ? reviews.length
      : cruise.reviewsCount && cruise.reviewsCount > 0
      ? cruise.reviewsCount
      : 0;
  const displayTitle = getLocalizedValue(cruise, 'title', language);
  const displayLead = getLocalizedValue(cruise, 'lead', language);
  const displayDescription = getLocalizedValue(cruise, 'description', language);
  const displayCruiseType =
    getLocalizedValue(cruise, 'cruiseType', language) || t('nav_cruises', 'Nile Cruises');
  const displayVesselType =
    getLocalizedValue(cruise, 'vesselType', language) || displayCruiseType;
  const displayDuration =
    getLocalizedValue(cruise, 'duration', language) ||
    `${cruise.durationNights} ${t('nights', 'Nights')}`;
  const displayRoute = getLocalizedValue(cruise, 'route', language);
  const displayCapacity = getLocalizedValue(cruise, 'capacity', language);
  const displayCabins = getLocalizedValue(cruise, 'cabins', language);
  const displayDiscount = getLocalizedValue(cruise, 'discount', language);
  const displayDining = getLocalizedTransField(
    cruise,
    'shipDining',
    language,
    cruise.shipInfo?.dining ?? ''
  );
  const displayCrewRatio = getLocalizedTransField(
    cruise,
    'shipCrewRatio',
    language,
    cruise.shipInfo?.crewRatio ?? ''
  );

  const metaDesc = displayLead || displayDescription;
  usePageMeta({
    title:
      displayTitle.length > 52
        ? displayTitle
        : `${displayTitle} — ${t('nav_cruises', 'Nile Cruises')}`,
    description: metaDesc,
    image: cruise.image,
  });

  const highlightsList = getLocalizedList(cruise, 'highlights', language);
  const amenitiesList = getLocalizedList(cruise, 'amenities', language);
  const itineraryList = cruise.itinerary || [];
  const localizedPorts = getLocalizedTransList(cruise, 'itineraryPorts', language);
  const localizedActivities = getLocalizedTransList(cruise, 'itineraryActivities', language);
  const localizedDescs = getLocalizedTransList(cruise, 'itineraryDescs', language);

  const cruiseSchema = useMemo(
    () =>
      buildCruiseGraph({
        cruise,
        title: displayTitle,
        description: metaDesc,
        cruiseType: displayCruiseType,
        lang: language,
        homeLabel: t('nav_home', 'Home'),
        cruisesLabel: t('nav_cruises', 'Nile Cruises'),
        itinerarySteps: itineraryList.map((stop, idx) => ({
          name: localizedPorts[idx] || stop.port,
          description: localizedActivities[idx] || localizedDescs[idx] || stop.activity || stop.desc,
        })),
      }),
    [cruise, displayTitle, metaDesc, displayCruiseType, language, t, itineraryList, localizedPorts, localizedActivities, localizedDescs]
  );
  useJsonLd('detail-schema', cruiseSchema);

  const gallery = Array.from(
    new Set(
      [
        ...(Array.isArray(cruise.images) ? cruise.images : []),
        ...(Array.isArray(cruise.gallery) ? cruise.gallery : []),
        cruise.image,
      ].filter((url): url is string => Boolean(url && url.trim()))
    )
  );

  return (
    <div className={styles.pageWrap}>
      {/* Hero Header */}
      <PageHero
        variant="detail"
        align="start"
        imageUrl={cruise.image}
        imageAlt={displayTitle}
        title={displayTitle}
        breadcrumbs={
          <>
            <Breadcrumbs
              items={[
                { label: t('nav_cruises', 'Nile Cruises'), path: '/nile-cruises' },
                { label: displayCruiseType, path: '/nile-cruises' },
                { label: displayTitle }
              ]}
            />
            <div className={styles.metaBadges}>
              <span className={styles.vesselBadge}>{displayVesselType}</span>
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
              <span className={styles.durationBadge}>⛵ {displayDuration}</span>
              {cruise.rating ? (
                <span className={styles.ratingBadge}>
                  ⭐ {cruise.rating}
                  {verifiedReviewCount > 0
                    ? ` (${verifiedReviewCount} ${t('detail_reviews_word', 'reviews')})`
                    : ''}
                </span>
              ) : null}
            </div>
          </>
        }
      >
        <p className={styles.routeText}>
          📍 {t('detail_route_label', 'Route:')} {displayRoute}
        </p>
      </PageHero>

      {/* Main Content Layout */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.layout}>
            {/* Left Column: Profile & Ports Itinerary */}
            <div className={styles.mainCol}>
              <div className={styles.card}>
                <h2 className={styles.cardHeading}>
                  {t('detail_vessel_profile', 'Vessel Profile & Character')}
                </h2>
                <p className={styles.overviewText}>{displayDescription}</p>

                {highlightsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_river_highlights', 'River Voyage Highlights')}
                    </h3>
                    <div className={styles.highlightsGrid}>
                      {highlightsList.map((highlight, index) => (
                        <div key={index} className={styles.highlightItem}>
                          <span className={styles.goldAnchor}>⚓</span>
                          <span>{highlight}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Gallery */}
                {gallery.length > 0 && (
                  <div className={styles.gallerySection}>
                    <h3 className={styles.subHeading}>
                      {t('detail_vessel_gallery', 'Vessel & River Scenery')}
                    </h3>
                    <ImageGallery images={gallery} alt={displayTitle} />
                  </div>
                )}

                {/* Port-by-Port Schedule */}
                {itineraryList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_port_schedule', 'Port-by-Port Sailing Schedule')}
                    </h3>
                    <div className={styles.timeline}>
                      {itineraryList.map((step, idx) => {
                        const portText = localizedPorts[idx] || step.port;
                        const actText = localizedActivities[idx] || step.activity;
                        const descText = localizedDescs[idx] || step.desc;
                        return (
                          <div key={idx} className={styles.portCard}>
                            <div className={styles.portHeader}>
                              <span className={styles.portBadge}>
                                {t('detail_day_label', 'Day')} {step.day || idx + 1}
                              </span>
                              <h4 className={styles.portName}>{portText}</h4>
                            </div>
                            <p className={styles.portActivity}>
                              <strong>{actText}</strong>
                              {descText && ` — ${descText}`}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Vessel Amenities */}
                {amenitiesList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_onboard_amenities', 'Onboard Amenities & Privileges')}
                    </h3>
                    <div className={styles.amenitiesGrid}>
                      {amenitiesList.map((amenity, index) => (
                        <div key={index} className={styles.amenityItem}>
                          <span className={styles.goldAnchor}>✓</span>
                          <span>{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Reviews */}
                <ReviewsSection
                  reviews={reviews}
                  title={t('detail_reviews_cruise', 'Traveler Reviews for This Cruise')}
                  compact
                />
              </div>
            </div>

            {/* Right Column: Cabin Selection & Booking */}
            <aside className={styles.sidebarCol}>
              <div className={styles.bookingCard}>
                <div className={styles.priceRow}>
                  <div>
                    <span className={styles.priceFrom}>{t('from_price', 'From')}</span>
                    {displayDiscount && (
                      <span
                        style={{
                          display: 'inline-block',
                          marginLeft: '0.45rem',
                          padding: '0.15rem 0.55rem',
                          borderRadius: '9999px',
                          background: 'rgba(220, 38, 38, 0.12)',
                          color: '#b91c1c',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                        }}
                      >
                        {displayDiscount}
                      </span>
                    )}
                    <div>
                      {cruise.originalPrice && cruise.originalPrice > cruise.price && (
                        <span
                          style={{
                            textDecoration: 'line-through',
                            color: 'var(--color-gray-400)',
                            fontSize: '1rem',
                            marginRight: '0.5rem',
                          }}
                        >
                          ${cruise.originalPrice}
                        </span>
                      )}
                      <span className={styles.priceVal}>${cruise.price}</span>
                      <span className={styles.pricePer}> {t('per_cabin', '/ cabin')}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.vesselSpecs}>
                  <div className={styles.specRow}>
                    <span className={styles.specLabel}>{t('detail_vessel_type', 'Vessel Type')}</span>
                    <span className={styles.specVal}>{displayVesselType}</span>
                  </div>
                  <div className={styles.specRow}>
                    <span className={styles.specLabel}>
                      {t('detail_sailing_duration', 'Sailing Duration')}
                    </span>
                    <span className={styles.specVal}>{displayDuration}</span>
                  </div>
                  <div className={styles.specRow}>
                    <span className={styles.specLabel}>
                      {t('detail_capacity_suites', 'Capacity & Suites')}
                    </span>
                    <span className={styles.specVal}>{displayCapacity}</span>
                  </div>
                  <div className={styles.specRow}>
                    <span className={styles.specLabel}>
                      {t('detail_stateroom_class', 'Stateroom Class')}
                    </span>
                    <span className={styles.specVal}>{displayCabins}</span>
                  </div>
                  {displayDining && (
                    <div className={styles.specRow}>
                      <span className={styles.specLabel}>{t('detail_dining', 'Dining')}</span>
                      <span className={styles.specVal}>{displayDining}</span>
                    </div>
                  )}
                  {displayCrewRatio && (
                    <div className={styles.specRow}>
                      <span className={styles.specLabel}>
                        {t('detail_service_level', 'Service Level')}
                      </span>
                      <span className={styles.specVal}>{displayCrewRatio}</span>
                    </div>
                  )}
                </div>

                <Link
                  to={`/plan-your-trip?type=cruise&slug=${encodeURIComponent(cruise.slug || cruise.id)}`}
                  className={styles.bookBtn}
                >
                  {t('detail_reserve_cabin', 'Reserve Cabin on this Cruise')}
                </Link>

                <div className={styles.allInclusiveBadge}>
                  ✦ {t('detail_all_inclusive_cruise', 'Full-Board Dining & All Temple Excursions Included')}
                </div>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      <MobileStickyBookingBar
        overline={t('starting_from', 'Starting from')}
        price={cruise.price}
        priceUnit={t('per_cabin', '/ cabin')}
        ctaLabel={t('detail_request_cabin', 'Request Cabin')}
        ctaTo={`/plan-your-trip?type=cruise&slug=${encodeURIComponent(cruise.slug || cruise.id)}`}
      />
    </div>
  );
};

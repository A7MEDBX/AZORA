import React from 'react';
import { Link } from 'react-router-dom';
import { Container, Breadcrumbs, ImageGallery, ReviewsSection } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import type { CruiseDetailTemplateProps } from './types';
import styles from './CruiseDetailTemplate.module.css';

export const CruiseDetailTemplate: React.FC<CruiseDetailTemplateProps> = ({
  cruise,
  reviews = [],
}) => {
  const { language } = useLanguage();
  const displayTitle = getLocalizedValue(cruise, 'title', language);
  const displayLead = getLocalizedValue(cruise, 'lead', language);
  const displayDescription = getLocalizedValue(cruise, 'description', language);

  usePageMeta({
    title: `${displayTitle} — Luxury Nile Charter`,
    description: displayLead || displayDescription,
    image: cruise.image
  });

  const highlightsList = getLocalizedList(cruise, 'highlights', language);
  const amenitiesList = getLocalizedList(cruise, 'amenities', language);
  const itineraryList = cruise.itinerary || [];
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
                { label: 'Nile Cruises', path: '/nile-cruises' },
                { label: cruise.cruiseType || 'Cruises', path: '/nile-cruises' },
                { label: displayTitle }
              ]}
            />
            <div className={styles.metaBadges}>
              <span className={styles.vesselBadge}>{cruise.vesselType || cruise.cruiseType}</span>
              {cruise.discount && (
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
                  {cruise.discount}
                </span>
              )}
              <span className={styles.durationBadge}>
                ⛵ {cruise.duration || `${cruise.durationNights} Nights`}
              </span>
              <span className={styles.ratingBadge}>
                ⭐ {cruise.rating} ({cruise.reviewsCount || 160} reviews)
              </span>
            </div>
          </>
        }
      >
        <p className={styles.routeText}>📍 Route: {cruise.route}</p>
      </PageHero>

      {/* Main Content Layout */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.layout}>
            {/* Left Column: Profile & Ports Itinerary */}
            <div className={styles.mainCol}>
              <div className={styles.card}>
                <h2 className={styles.cardHeading}>Vessel Profile & Character</h2>
                <p className={styles.overviewText}>{displayDescription}</p>

                {highlightsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>River Voyage Highlights</h3>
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
                    <h3 className={styles.subHeading}>Vessel & River Scenery</h3>
                    <ImageGallery images={gallery} alt={cruise.title} />
                  </div>
                )}

                {/* Port-by-Port Schedule */}
                {itineraryList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>Port-by-Port Sailing Schedule</h3>
                    <div className={styles.timeline}>
                      {itineraryList.map((step, idx) => (
                        <div key={idx} className={styles.portCard}>
                          <div className={styles.portHeader}>
                            <span className={styles.portBadge}>Day {step.day || idx + 1}</span>
                            <h4 className={styles.portName}>{step.port}</h4>
                          </div>
                          <p className={styles.portActivity}>
                            <strong>{step.activity}</strong>
                            {step.desc && ` — ${step.desc}`}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Vessel Amenities */}
                {amenitiesList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>Onboard Amenities & Privileges</h3>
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
                  title="Traveler Reviews for This Cruise"
                  compact
                />
              </div>
            </div>

            {/* Right Column: Cabin Selection & Booking */}
            <aside className={styles.sidebarCol}>
              <div className={styles.bookingCard}>
                <div className={styles.priceRow}>
                  <div>
                    <span className={styles.priceFrom}>From</span>
                    {cruise.discount && (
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
                        {cruise.discount}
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
                      <span className={styles.pricePer}> / cabin</span>
                    </div>
                  </div>
                </div>

                <div className={styles.vesselSpecs}>
                  <div className={styles.specRow}>
                    <span className={styles.specLabel}>Vessel Type</span>
                    <span className={styles.specVal}>{cruise.vesselType || cruise.cruiseType}</span>
                  </div>
                  <div className={styles.specRow}>
                    <span className={styles.specLabel}>Sailing Duration</span>
                    <span className={styles.specVal}>{cruise.duration}</span>
                  </div>
                  <div className={styles.specRow}>
                    <span className={styles.specLabel}>Capacity & Suites</span>
                    <span className={styles.specVal}>{cruise.capacity}</span>
                  </div>
                  <div className={styles.specRow}>
                    <span className={styles.specLabel}>Stateroom Class</span>
                    <span className={styles.specVal}>{cruise.cabins}</span>
                  </div>
                  {cruise.shipInfo?.dining && (
                    <div className={styles.specRow}>
                      <span className={styles.specLabel}>Dining</span>
                      <span className={styles.specVal}>{cruise.shipInfo.dining}</span>
                    </div>
                  )}
                  {cruise.shipInfo?.crewRatio && (
                    <div className={styles.specRow}>
                      <span className={styles.specLabel}>Service Level</span>
                      <span className={styles.specVal}>{cruise.shipInfo.crewRatio}</span>
                    </div>
                  )}
                </div>

                <Link
                  to={`/plan-your-trip?type=cruise&slug=${encodeURIComponent(cruise.slug || cruise.id)}`}
                  className={styles.bookBtn}
                >
                  Reserve Cabin on this Cruise
                </Link>

                <div className={styles.allInclusiveBadge}>
                  ✦ Full-Board Dining & All Temple Excursions Included
                </div>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </div>
  );
};

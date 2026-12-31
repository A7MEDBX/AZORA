import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Container, Breadcrumbs, ImageGallery } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { MobileStickyBookingBar } from '@/components/common/MobileStickyBookingBar';
import { PackageCard, ExperienceCard } from '@/components/cards';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { useLanguage } from '@/context/LanguageContext';
import { buildDestinationSchema } from '@/utils/structuredData';
import {
  getLocalizedList,
  getLocalizedTransField,
  getLocalizedTransList,
  getLocalizedValue,
} from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import type { DestinationDetailTemplateProps } from './types';
import styles from './DestinationDetailTemplate.module.css';

export const DestinationDetailTemplate: React.FC<DestinationDetailTemplateProps> = ({
  destination,
  relatedTours = []
}) => {
  const { language, t, localizePath } = useLanguage();
  const displayName = getLocalizedValue(destination, 'name', language);
  const displayTagline = getLocalizedValue(destination, 'tagline', language);
  const displayShortDesc = getLocalizedValue(destination, 'shortDescription', language);
  const displayDescription = getLocalizedValue(destination, 'description', language);
  const displayCategory = getLocalizedValue(destination, 'category', language);
  const displayBestSeason =
    getLocalizedTransField(
      destination,
      'bestSeason',
      language,
      destination.practicalInfo?.bestSeason ?? ''
    ) || getLocalizedValue(destination, 'bestTimeToVisit', language);
  const displayClimate = getLocalizedTransField(
    destination,
    'climate',
    language,
    destination.practicalInfo?.climate ?? ''
  );
  const displayAirport = getLocalizedTransField(
    destination,
    'airport',
    language,
    destination.practicalInfo?.airport ?? ''
  );
  const displayStay = getLocalizedTransField(
    destination,
    'recommendedStay',
    language,
    destination.practicalInfo?.recommendedStay ?? ''
  );
  const localTips = getLocalizedTransList(
    destination,
    'localTips',
    language,
    destination.practicalInfo?.localTips ?? []
  );

  const highlights = getLocalizedList(destination, 'highlights', language);
  const gallery =
    Array.isArray(destination.gallery) && destination.gallery.length > 0
      ? destination.gallery
      : [destination.image];

  const metaDesc = displayShortDesc || displayDescription;
  usePageMeta({
    title:
      displayName.length > 48
        ? displayName
        : `${displayName} — ${t('nav_destinations', 'Destinations')}`,
    description: metaDesc,
    image: destination.heroImage || destination.image,
  });

  const destinationSchema = useMemo(
    () =>
      buildDestinationSchema({
        destination,
        name: displayName,
        description: metaDesc,
        highlights,
        lang: language,
        homeLabel: t('nav_home', 'Home'),
        destinationsLabel: t('nav_destinations', 'Destinations'),
      }),
    [destination, displayName, metaDesc, highlights, language, t]
  );
  useJsonLd('detail-schema', destinationSchema);

  return (
    <div className={styles.pageWrap}>
      {/* Hero Section */}
      <PageHero
        variant="detail"
        align="start"
        imageUrl={destination.heroImage || destination.image}
        imageAlt={displayName}
        overline={displayCategory}
        title={displayName}
        subtitle={displayTagline}
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: t('nav_destinations', 'Destinations'), path: '/destinations' },
              { label: displayName }
            ]}
          />
        }
      />

      {/* Main Content & Itineraries */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.contentLayout}>
            {/* Left Column: Story & Highlights */}
            <div className={styles.mainCol}>
              <div className={styles.storyCard}>
                <h2 className={styles.sectionHeading}>
                  {t('detail_essence_of', 'The Essence of')} {displayName}
                </h2>
                <p className={styles.descriptionText}>{displayDescription}</p>

                {highlights.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_unmissable_highlights', 'Unmissable Highlights')}
                    </h3>
                    <div className={styles.highlightsGrid}>
                      {highlights.map((highlight, index) => (
                        <div key={index} className={styles.highlightItem}>
                          <span className={styles.highlightIcon}>✨</span>
                          <span className={styles.highlightText}>{highlight}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Gallery */}
                {gallery.length > 0 && (
                  <div className={styles.gallerySection}>
                    <h3 className={styles.subHeading}>
                      {t('detail_visual_journey', 'Visual Journey')}
                    </h3>
                    <ImageGallery images={gallery} alt={displayName} />
                  </div>
                )}
              </div>

              {/* Related Tours */}
              {relatedTours.length > 0 && (
                <div className={styles.toursSection}>
                  <h2 className={styles.sectionHeading}>
                    {t('detail_available_tours_in', 'Available Private Tours in')} {displayName} ({relatedTours.length})
                  </h2>

                  <div className={styles.toursList}>
                    {relatedTours.map(tour => {
                      const tourTitle = getLocalizedValue(tour, 'title', language);
                      const tourCategory =
                        getLocalizedValue(tour, 'category', language) ||
                        t('private_tour', 'Private Tour');
                      const tourDuration = getLocalizedValue(tour, 'duration', language);
                      const tourDiscount = getLocalizedValue(tour, 'discount', language);
                      const tourDesc =
                        getLocalizedValue(tour, 'overview', language) ||
                        getLocalizedValue(tour, 'description', language) ||
                        getLocalizedValue(tour, 'subheadline', language);
                      return (
                        <div key={tour.id} className={styles.tourCard}>
                          <img
                            {...buildResponsiveImageProps(tour.image, 'card')}
                            alt={tourTitle}
                            className={styles.tourImg}
                            loading="lazy"
                            decoding="async"
                          />
                          <div className={styles.tourDetails}>
                            <div className={styles.tourHeader}>
                              <span className={styles.tourCategory}>{tourCategory}</span>
                              {tourDuration && (
                                <span className={styles.tourDuration}>⏱️ {tourDuration}</span>
                              )}
                            </div>
                            <h3 className={styles.tourTitle}>{tourTitle}</h3>
                            <p className={styles.tourOverview}>{tourDesc}</p>
                            <div className={styles.tourFooter}>
                              <div>
                                <span className={styles.priceLabel}>{t('from_price', 'From')}</span>
                                {tour.originalPrice && tour.originalPrice > tour.price && (
                                  <span
                                    style={{
                                      textDecoration: 'line-through',
                                      color: 'var(--color-gray-600)',
                                      fontSize: '0.88rem',
                                      marginRight: '0.4rem',
                                    }}
                                  >
                                    ${tour.originalPrice}
                                  </span>
                                )}
                                <span className={styles.priceVal}>${tour.price}</span>
                                <span className={styles.pricePer}> {t('per_person_slash', '/ person')}</span>
                                {tourDiscount && (
                                  <span
                                    style={{
                                      marginLeft: '0.45rem',
                                      padding: '0.15rem 0.5rem',
                                      borderRadius: '9999px',
                                      background: 'rgba(220, 38, 38, 0.12)',
                                      color: '#b91c1c',
                                      fontSize: '0.7rem',
                                      fontWeight: 800,
                                      textTransform: 'uppercase',
                                    }}
                                  >
                                    {tourDiscount}
                                  </span>
                                )}
                              </div>
                              <Link to={localizePath(`/tours/${tour.slug || tour.id}`)} className={styles.bookBtn}>
                                {t('detail_explore_tour', 'Explore Tour')}
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Linked Packages */}
              {Array.isArray(destination.packages) && destination.packages.length > 0 && (
                <div className={styles.toursSection}>
                  <h2 className={styles.sectionHeading}>
                    {t('detail_packages_including', 'Multi-Day Packages Including')} {displayName} ({destination.packages.length})
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                    {destination.packages.map((pkg) => (
                      <PackageCard key={pkg.id} pkg={pkg} />
                    ))}
                  </div>
                </div>
              )}

              {/* Linked Experiences */}
              {Array.isArray(destination.experiences) && destination.experiences.length > 0 && (
                <div className={styles.toursSection}>
                  <h2 className={styles.sectionHeading}>
                    {t('detail_experiences_in', 'Curated Experiences in')} {displayName} ({destination.experiences.length})
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                    {destination.experiences.map((exp) => (
                      <ExperienceCard key={exp.id} experience={exp} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className={styles.sidebarCol}>
              <div className={styles.factsCard}>
                <h3 className={styles.factsHeading}>
                  {t('detail_destination_intel', 'Destination Intelligence')}
                </h3>

                <div className={styles.factItem}>
                  <span className={styles.factLabel}>
                    {t('detail_region_class', 'Region & Classification')}
                  </span>
                  <span className={styles.factValue}>{displayCategory}</span>
                </div>

                {displayBestSeason && (
                  <div className={styles.factItem}>
                    <span className={styles.factLabel}>
                      {t('detail_optimal_season', 'Optimal Visiting Season')}
                    </span>
                    <span className={styles.factValue}>{displayBestSeason}</span>
                  </div>
                )}

                {displayClimate && (
                  <div className={styles.factItem}>
                    <span className={styles.factLabel}>
                      {t('detail_climate_terrain', 'Climate & Terrain')}
                    </span>
                    <span className={styles.factValue}>{displayClimate}</span>
                  </div>
                )}

                {displayAirport && (
                  <div className={styles.factItem}>
                    <span className={styles.factLabel}>{t('detail_arrival_hub', 'Arrival Hub')}</span>
                    <span className={styles.factValue}>{displayAirport}</span>
                  </div>
                )}

                {displayStay && (
                  <div className={styles.factItem}>
                    <span className={styles.factLabel}>
                      {t('detail_recommended_stay', 'Recommended Stay')}
                    </span>
                    <span className={styles.factValue}>{displayStay}</span>
                  </div>
                )}

                {localTips.length > 0 && (
                  <div className={styles.factItem}>
                    <span className={styles.factLabel}>
                      {t('detail_insider_tips', 'Curator’s Insider Tips')}
                    </span>
                    <ul className={styles.localTipsList}>
                      {localTips.map((tip, idx) => (
                        <li key={idx} className={styles.localTipItem}>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className={styles.factItem}>
                  <span className={styles.factLabel}>
                    {t('detail_curated_experiences_label', 'Curated Experiences')}
                  </span>
                  <span className={styles.factValue}>
                    {destination.tourCount || relatedTours.length}+{' '}
                    {t('detail_private_itineraries_suffix', 'Private Itineraries')}
                  </span>
                </div>

                <Link
                  to={localizePath(`/plan-your-trip?type=destination&slug=${encodeURIComponent(destination.slug)}`)}
                  className={styles.customPlanBtn}
                >
                  {t('detail_plan_bespoke_journey', 'Plan Bespoke Journey')} — {displayName}
                </Link>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      <MobileStickyBookingBar
        overline={displayName}
        price={destination.startingPrice}
        priceUnit={t('per_tour', '/ tour')}
        fallbackText={t('detail_custom_itinerary_short', 'Tailor-Made')}
        ctaLabel={t('btn_plan_trip', 'Plan Journey')}
        ctaTo={`/plan-your-trip?type=destination&slug=${encodeURIComponent(destination.slug)}`}
      />
    </div>
  );
};

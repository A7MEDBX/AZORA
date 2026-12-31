import React, { useMemo, useState } from 'react';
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
import { buildTourGraph } from '@/utils/structuredData';
import {
  getLocalizedList,
  getLocalizedTransList,
  getLocalizedValue,
} from '@/utils/localize';
import type { TourDetailTemplateProps } from './types';
import styles from './TourDetailTemplate.module.css';

export const TourDetailTemplate: React.FC<TourDetailTemplateProps> = ({
  tour,
  reviews = [],
}) => {
  const { language, t, localizePath } = useLanguage();
  const displayTitle = getLocalizedValue(tour, 'title', language);
  const displayCategory = getLocalizedValue(tour, 'category', language);
  const displayBadge = getLocalizedValue(tour, 'badge', language);
  const displayDuration = getLocalizedValue(tour, 'duration', language);
  const displayDiscount = getLocalizedValue(tour, 'discount', language);
  const desc =
    getLocalizedValue(tour, 'description', language) ||
    getLocalizedValue(tour, 'overview', language) ||
    getLocalizedValue(tour, 'subheadline', language);

  usePageMeta({
    title:
      displayTitle.length > 52
        ? displayTitle
        : `${displayTitle} — ${t('private_tour', 'Private Tour')}`,
    description: desc,
    image: tour.image,
  });

  const [partySize, setPartySize] = useState('2');
  const [preferredDate, setPreferredDate] = useState('');
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const verifiedReviewCount =
    reviews.length > 0 ? reviews.length : tour.reviewsCount && tour.reviewsCount > 0 ? tour.reviewsCount : 0;

  const cityName =
    (tour.destination ? getLocalizedValue(tour.destination, 'name', language) : '') ||
    getLocalizedValue(tour, 'city', language) ||
    tour.destinationName ||
    t('card_egypt', 'Egypt');
  const localizedIncluded = getLocalizedList(tour, 'included', language);
  const inclusionsList =
    localizedIncluded.length > 0 ? localizedIncluded : (tour.inclusions || tour.included || []);
  const exclusionsList = getLocalizedList(tour, 'excluded', language);
  const highlightsList = getLocalizedList(tour, 'highlights', language);
  const itineraryList = tour.itinerary || [];
  const localizedItinTitles = getLocalizedTransList(tour, 'itineraryTitles', language);
  const localizedItinDescs = getLocalizedTransList(tour, 'itineraryDescs', language);

  const tourSchema = useMemo(
    () =>
      buildTourGraph({
        tour,
        title: displayTitle,
        description: desc,
        category: displayCategory,
        lang: language,
        homeLabel: t('nav_home', 'Home'),
        toursLabel: t('nav_tours', 'Tours'),
        cityLabel: cityName,
        itinerarySteps: itineraryList.map((step, idx) => ({
          name: localizedItinTitles[idx] || step.title,
          description: localizedItinDescs[idx] || step.desc,
        })),
      }),
    [tour, displayTitle, desc, displayCategory, language, t, cityName, itineraryList, localizedItinTitles, localizedItinDescs]
  );
  useJsonLd('detail-schema', tourSchema);

  const gallery = Array.from(
    new Set(
      [
        ...(Array.isArray(tour.images) ? tour.images : []),
        ...(Array.isArray(tour.gallery) ? tour.gallery : []),
        tour.image,
      ].filter((url): url is string => Boolean(url && url.trim()))
    )
  );

  const reservationUrl = localizePath(
    `/plan-your-trip?type=tour&slug=${encodeURIComponent(tour.slug || tour.id)}${
      preferredDate ? `&date=${encodeURIComponent(preferredDate)}` : ''
    }&travelers=${encodeURIComponent(partySize)}`
  );

  return (
    <div className={styles.pageWrap}>
      {/* Hero Header */}
      <PageHero
        variant="detail"
        align="start"
        imageUrl={tour.image}
        imageAlt={displayTitle}
        title={displayTitle}
        breadcrumbs={
          <>
            <Breadcrumbs
              items={[
                { label: t('nav_tours', 'Tours'), path: '/tours' },
                { label: cityName, path: tour.destinationSlug ? `/destinations/${tour.destinationSlug}` : undefined },
                { label: displayTitle }
              ]}
            />
            <div className={styles.metaBadges}>
              <span className={styles.categoryBadge}>{displayCategory}</span>
              {displayBadge && <span className={styles.featuredBadge}>{displayBadge}</span>}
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
              {tour.rating ? (
                <span className={styles.ratingBadge}>
                  ⭐ {tour.rating}
                  {verifiedReviewCount > 0
                    ? ` (${verifiedReviewCount} ${t('detail_reviews_word', 'reviews')})`
                    : ''}
                </span>
              ) : null}
            </div>
          </>
        }
      >
        <p className={styles.quickDetails}>
          <span>📍 {cityName}</span>
          <span>•</span>
          <span>⏱️ {displayDuration}</span>
          <span>•</span>
          <span>👥 {t('detail_private_guided_tour', '100% Private Guided Tour')}</span>
        </p>
      </PageHero>

      {/* Main Content Layout */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.layout}>
            {/* Left Column: Details & Itinerary */}
            <div className={styles.mainCol}>
              <div className={styles.card}>
                <h2 className={styles.cardHeading}>{t('detail_tour_overview', 'Tour Overview')}</h2>
                <p className={styles.overviewText}>{desc}</p>

                {highlightsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('card_curated_highlights', 'Curated Highlights')}
                    </h3>
                    <div className={styles.highlightsGrid}>
                      {highlightsList.map((highlight, index) => (
                        <div key={index} className={styles.highlightItem}>
                          <span className={styles.checkIcon}>✓</span>
                          <span>{highlight}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Linked Destination */}
                <LinkedDestinationsSection
                  destinations={tour.destination ? [tour.destination] : undefined}
                  title={t('linked_featured_destination', 'Featured Destination')}
                />

                {/* Visual Gallery */}
                {gallery.length > 0 && (
                  <div className={styles.gallerySection}>
                    <h3 className={styles.subHeading}>
                      {t('detail_tour_imagery', 'Tour Imagery')}
                    </h3>
                    <ImageGallery images={gallery} alt={displayTitle} />
                  </div>
                )}

                {/* Full Itinerary Timeline */}
                {itineraryList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_itinerary_timeline', 'Itinerary Timeline')}
                    </h3>
                    <div className={styles.timeline}>
                      {itineraryList.map((step, idx) => (
                        <div key={idx} className={styles.timelineStep}>
                          <div className={styles.stepMarker}>{idx + 1}</div>
                          <div className={styles.stepContent}>
                            <h4 className={styles.stepTitle}>
                              {localizedItinTitles[idx] || step.title}
                            </h4>
                            <p className={styles.stepDesc}>
                              {localizedItinDescs[idx] || step.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* What's Included */}
                {inclusionsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_whats_included', 'What’s Included')}
                    </h3>
                    <div className={styles.inclusionsList}>
                      {inclusionsList.map((item, index) => (
                        <div key={index} className={styles.inclusionItem}>
                          <span className={styles.checkIcon}>✓</span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* What's Excluded */}
                {exclusionsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_whats_excluded', 'What’s Excluded')}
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
                  title={t('detail_reviews_tour', 'Traveler Reviews for This Tour')}
                  compact
                />
              </div>
            </div>

            {/* Right Column: Sticky Booking Widget */}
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
                      {tour.originalPrice && tour.originalPrice > tour.price && (
                        <span
                          style={{
                            textDecoration: 'line-through',
                            color: 'var(--color-gray-400)',
                            fontSize: '1rem',
                            marginRight: '0.5rem',
                          }}
                        >
                          ${tour.originalPrice}
                        </span>
                      )}
                      <span className={styles.priceVal}>${tour.price}</span>
                      <span className={styles.pricePer}> {t('per_person_slash', '/ person')}</span>
                    </div>
                  </div>
                  <span className={styles.guaranteeTag}>
                    {t('detail_best_price_guarantee', 'Best Price Guarantee')}
                  </span>
                </div>

                <div className={styles.bookingForm}>
                  <div className={styles.formGroup}>
                    <label htmlFor="tour-pref-date">
                      {t('detail_select_preferred_date', 'Select Preferred Date')}
                    </label>
                    <input
                      id="tour-pref-date"
                      type="date"
                      min={todayIso}
                      value={preferredDate}
                      onChange={e => setPreferredDate(e.target.value)}
                      className={styles.formInput}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="tour-party-size">{t('detail_party_size', 'Party Size')}</label>
                    <select
                      id="tour-party-size"
                      value={partySize}
                      onChange={e => setPartySize(e.target.value)}
                      className={styles.formSelect}
                    >
                      <option value="1">{t('detail_party_1', '1 Traveler (Solo)')}</option>
                      <option value="2">{t('detail_party_2', '2 Travelers (Couples)')}</option>
                      <option value="3">{t('detail_party_3', '3 Travelers')}</option>
                      <option value="4">{t('detail_party_4', '4 Travelers (Small Group)')}</option>
                      <option value="5+">{t('detail_party_5', '5+ Travelers (Private Group)')}</option>
                    </select>
                  </div>

                  <Link to={reservationUrl} className={styles.reserveBtn}>
                    {t('detail_book_this_tour', 'Book This Tour')}
                  </Link>

                  <p className={styles.policyNote}>
                    🔒{' '}
                  {t(
                    'detail_free_cancel_note',
                    'Confirmed bookings require a 25%–30% non-refundable deposit (50% for Peak Seasons & Private Charters). Subject to our strict Cancellation & Refund Policy.'
                  )}{' '}
                  <Link
                    to={localizePath('/cancellation-policy')}
                    style={{ color: 'var(--color-egyptian-gold-text)', textDecoration: 'underline', fontWeight: 600 }}
                  >
                    {t('footer_cancellation', 'Cancellation Policy')}
                  </Link>
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      <MobileStickyBookingBar
        overline={t('from_price', 'From')}
        price={tour.price}
        priceUnit={t('per_person_slash', '/ person')}
        ctaLabel={t('detail_book_this_tour', 'Book This Tour')}
        ctaTo={reservationUrl}
      />
    </div>
  );
};

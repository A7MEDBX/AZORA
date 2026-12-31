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
import { buildExperienceGraph } from '@/utils/structuredData';
import {
  getLocalizedList,
  getLocalizedTransField,
  getLocalizedTransList,
  getLocalizedValue,
} from '@/utils/localize';
import type { ExperienceDetailTemplateProps } from './types';
import styles from './ExperienceDetailTemplate.module.css';

export const ExperienceDetailTemplate: React.FC<ExperienceDetailTemplateProps> = ({
  experience,
  reviews = [],
}) => {
  const { language, t } = useLanguage();
  const verifiedReviewCount =
    reviews.length > 0
      ? reviews.length
      : experience.reviewsCount && experience.reviewsCount > 0
      ? experience.reviewsCount
      : 0;
  const displayTitle = getLocalizedValue(experience, 'title', language);
  const displayDescription = getLocalizedValue(experience, 'description', language);
  const displayCategory = getLocalizedValue(experience, 'category', language);
  const displayBadge = getLocalizedValue(experience, 'badge', language);
  const displayDuration = getLocalizedValue(experience, 'duration', language);
  const displayLocation =
    getLocalizedValue(experience, 'location', language) ||
    (experience.destination ? getLocalizedValue(experience.destination, 'name', language) : '');
  const displayDiscount = getLocalizedValue(experience, 'discount', language);
  const displayCta =
    getLocalizedValue(experience, 'inquiryCta', language) ||
    t('detail_reserve_experience', 'Reserve Experience');
  const displayTiming = getLocalizedTransField(
    experience,
    'timing',
    language,
    experience.practicalInfo?.timing ?? ''
  );
  const displayDifficulty = getLocalizedTransField(
    experience,
    'physicalLevel',
    language,
    experience.practicalInfo?.physicalLevel ?? ''
  );
  const displayDressCode = getLocalizedTransField(
    experience,
    'dressCode',
    language,
    experience.practicalInfo?.dressCode ?? ''
  );
  const includedList = getLocalizedTransList(
    experience,
    'practicalIncluded',
    language,
    experience.practicalInfo?.included ?? []
  );

  usePageMeta({
    title:
      displayTitle.length > 52
        ? displayTitle
        : `${displayTitle} — ${t('nav_experiences', 'Experiences')}`,
    description: displayDescription,
    image: experience.image,
  });

  const highlightsList = getLocalizedList(experience, 'highlights', language);

  const experienceSchema = useMemo(
    () =>
      buildExperienceGraph({
        experience,
        title: displayTitle,
        description: displayDescription,
        category: displayCategory,
        lang: language,
        homeLabel: t('nav_home', 'Home'),
        experiencesLabel: t('nav_experiences', 'Experiences'),
        highlights: highlightsList,
      }),
    [experience, displayTitle, displayDescription, displayCategory, language, t, highlightsList]
  );
  useJsonLd('detail-schema', experienceSchema);
  const gallery = Array.from(
    new Set(
      [
        ...(Array.isArray(experience.gallery) ? experience.gallery : []),
        experience.image,
      ].filter((url): url is string => Boolean(url && url.trim()))
    )
  );

  return (
    <div className={styles.pageWrap}>
      {/* Hero Header */}
      <PageHero
        variant="detail"
        align="start"
        imageUrl={experience.image}
        imageAlt={displayTitle}
        title={displayTitle}
        breadcrumbs={
          <>
            <Breadcrumbs
              items={[
                { label: t('nav_experiences', 'Experiences'), path: '/experiences' },
                { label: displayCategory, path: '/experiences' },
                { label: displayTitle }
              ]}
            />
            <div className={styles.metaBadges}>
              <span className={styles.categoryBadge}>{displayCategory}</span>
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
              {experience.rating ? (
                <span className={styles.ratingBadge}>
                  ⭐ {experience.rating}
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
          <span>📍 {displayLocation}</span>
          <span>•</span>
          <span>⏱️ {displayDuration}</span>
          <span>•</span>
          <span>✨ {t('detail_curated_luxury_encounter', 'Curated Luxury Encounter')}</span>
        </p>
      </PageHero>

      {/* Main Content Layout */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.layout}>
            {/* Left Column: Details */}
            <div className={styles.mainCol}>
              <div className={styles.card}>
                <h2 className={styles.cardHeading}>
                  {t('detail_experience_essence', 'Experience Essence')}
                </h2>
                <p className={styles.overviewText}>{displayDescription}</p>

                {highlightsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_signature_highlights', 'Signature Highlights')}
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

                {/* Linked Destination */}
                <LinkedDestinationsSection
                  destinations={experience.destination ? [experience.destination] : undefined}
                  title={t('linked_featured_destination', 'Featured Destination')}
                />

                {/* Gallery */}
                {gallery.length > 0 && (
                  <div className={styles.gallerySection}>
                    <h3 className={styles.subHeading}>
                      {t('detail_experience_visuals', 'Experience Visuals')}
                    </h3>
                    <ImageGallery images={gallery} alt={displayTitle} />
                  </div>
                )}

                {/* Included Services */}
                {includedList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>
                      {t('detail_included_experience', 'Included in this Experience')}
                    </h3>
                    <div className={styles.inclusionsList}>
                      {includedList.map((item, index) => (
                        <div key={index} className={styles.inclusionItem}>
                          <span className={styles.goldStar}>✓</span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Reviews */}
                <ReviewsSection
                  reviews={reviews}
                  title={t('detail_reviews_experience', 'Traveler Reviews for This Experience')}
                  compact
                />
              </div>
            </div>

            {/* Right Column: Booking Widget */}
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
                      {experience.originalPrice && experience.originalPrice > experience.price && (
                        <span
                          style={{
                            textDecoration: 'line-through',
                            color: 'var(--color-gray-400)',
                            fontSize: '1rem',
                            marginRight: '0.5rem',
                          }}
                        >
                          ${experience.originalPrice}
                        </span>
                      )}
                      <span className={styles.priceVal}>${experience.price}</span>
                      <span className={styles.pricePer}> {t('per_person_slash', '/ person')}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.factsList}>
                  <div className={styles.factRow}>
                    <span className={styles.factLabel}>{t('detail_location', 'Location')}</span>
                    <span className={styles.factVal}>{displayLocation}</span>
                  </div>
                  <div className={styles.factRow}>
                    <span className={styles.factLabel}>{t('detail_duration', 'Duration')}</span>
                    <span className={styles.factVal}>{displayDuration}</span>
                  </div>
                  {displayTiming && (
                    <div className={styles.factRow}>
                      <span className={styles.factLabel}>{t('detail_timing', 'Timing')}</span>
                      <span className={styles.factVal}>{displayTiming}</span>
                    </div>
                  )}
                  {displayDifficulty && (
                    <div className={styles.factRow}>
                      <span className={styles.factLabel}>{t('detail_difficulty', 'Difficulty')}</span>
                      <span className={styles.factVal}>{displayDifficulty}</span>
                    </div>
                  )}
                  {displayDressCode && (
                    <div className={styles.factRow}>
                      <span className={styles.factLabel}>{t('detail_dress_code', 'Dress Code')}</span>
                      <span className={styles.factVal}>{displayDressCode}</span>
                    </div>
                  )}
                </div>

                <Link
                  to={`/plan-your-trip?type=experience&slug=${encodeURIComponent(experience.slug || experience.id)}`}
                  className={styles.bookBtn}
                >
                  {displayCta}
                </Link>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      <MobileStickyBookingBar
        overline={t('from_price', 'From')}
        price={experience.price}
        priceUnit={t('per_person_slash', '/ person')}
        ctaLabel={displayCta}
        ctaTo={`/plan-your-trip?type=experience&slug=${encodeURIComponent(experience.slug || experience.id)}`}
      />
    </div>
  );
};

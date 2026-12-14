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
import type { ExperienceDetailTemplateProps } from './types';
import styles from './ExperienceDetailTemplate.module.css';

export const ExperienceDetailTemplate: React.FC<ExperienceDetailTemplateProps> = ({
  experience,
  reviews = [],
}) => {
  const { language } = useLanguage();
  const displayTitle = getLocalizedValue(experience, 'title', language);
  const displayDescription = getLocalizedValue(experience, 'description', language);

  usePageMeta({
    title: `${displayTitle} — Signature Experience`,
    description: displayDescription,
    image: experience.image
  });

  const highlightsList = getLocalizedList(experience, 'highlights', language);
  const gallery = Array.from(
    new Set(
      [
        ...(Array.isArray(experience.gallery) ? experience.gallery : []),
        experience.image,
      ].filter((url): url is string => Boolean(url && url.trim()))
    )
  );
  const includedList = experience.practicalInfo?.included || [];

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
                { label: 'Experiences', path: '/experiences' },
                { label: experience.category, path: '/experiences' },
                { label: displayTitle }
              ]}
            />
            <div className={styles.metaBadges}>
              <span className={styles.categoryBadge}>{experience.category}</span>
              {experience.badge && <span className={styles.badge}>{experience.badge}</span>}
              {experience.discount && (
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
                  {experience.discount}
                </span>
              )}
              <span className={styles.ratingBadge}>
                ⭐ {experience.rating || 4.9} ({experience.reviewsCount || 240} reviews)
              </span>
            </div>
          </>
        }
      >
        <p className={styles.quickDetails}>
          <span>📍 {experience.location}</span>
          <span>•</span>
          <span>⏱️ {experience.duration}</span>
          <span>•</span>
          <span>✨ Curated Luxury Encounter</span>
        </p>
      </PageHero>

      {/* Main Content Layout */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.layout}>
            {/* Left Column: Details */}
            <div className={styles.mainCol}>
              <div className={styles.card}>
                <h2 className={styles.cardHeading}>Experience Essence</h2>
                <p className={styles.overviewText}>{displayDescription}</p>

                {highlightsList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>Signature Highlights</h3>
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
                  title="Featured Destination"
                />

                {/* Gallery */}
                {gallery.length > 0 && (
                  <div className={styles.gallerySection}>
                    <h3 className={styles.subHeading}>Experience Visuals</h3>
                    <ImageGallery images={gallery} alt={experience.title} />
                  </div>
                )}

                {/* Included Services */}
                {includedList.length > 0 && (
                  <>
                    <h3 className={styles.subHeading}>Included in this Experience</h3>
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
                  title="Traveler Reviews for This Experience"
                  compact
                />
              </div>
            </div>

            {/* Right Column: Booking Widget */}
            <aside className={styles.sidebarCol}>
              <div className={styles.bookingCard}>
                <div className={styles.priceRow}>
                  <div>
                    <span className={styles.priceFrom}>From</span>
                    {experience.discount && (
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
                        {experience.discount}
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
                      <span className={styles.pricePer}> / person</span>
                    </div>
                  </div>
                </div>

                <div className={styles.factsList}>
                  <div className={styles.factRow}>
                    <span className={styles.factLabel}>Location</span>
                    <span className={styles.factVal}>{experience.location}</span>
                  </div>
                  <div className={styles.factRow}>
                    <span className={styles.factLabel}>Duration</span>
                    <span className={styles.factVal}>{experience.duration}</span>
                  </div>
                  {experience.practicalInfo?.timing && (
                    <div className={styles.factRow}>
                      <span className={styles.factLabel}>Timing</span>
                      <span className={styles.factVal}>{experience.practicalInfo.timing}</span>
                    </div>
                  )}
                  {experience.practicalInfo?.physicalLevel && (
                    <div className={styles.factRow}>
                      <span className={styles.factLabel}>Difficulty</span>
                      <span className={styles.factVal}>{experience.practicalInfo.physicalLevel}</span>
                    </div>
                  )}
                  {experience.practicalInfo?.dressCode && (
                    <div className={styles.factRow}>
                      <span className={styles.factLabel}>Dress Code</span>
                      <span className={styles.factVal}>{experience.practicalInfo.dressCode}</span>
                    </div>
                  )}
                </div>

                <Link
                  to={`/plan-your-trip?type=experience&slug=${encodeURIComponent(experience.slug || experience.id)}`}
                  className={styles.bookBtn}
                >
                  {experience.inquiryCta || 'Reserve Experience'}
                </Link>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </div>
  );
};

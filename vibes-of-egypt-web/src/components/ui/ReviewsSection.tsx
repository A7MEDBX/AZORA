import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Review } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { formatLocalizedDate } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './ReviewsSection.module.css';

export interface ReviewsSectionProps {
  reviews: Review[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

const StarIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg
    className={filled ? styles.starFilled : styles.starEmpty}
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.955a1 1 0 00.95.69h4.158c.969 0 1.371 1.24.588 1.81l-3.364 2.444a1 1 0 00-.364 1.118l1.287 3.955c.3.921-.755 1.688-1.54 1.118l-3.364-2.444a1 1 0 00-1.176 0l-3.364 2.444c-.784.57-1.838-.197-1.539-1.118l1.286-3.955a1 1 0 00-.364-1.118L2.067 9.382c-.783-.57-.38-1.81.588-1.81h4.158a1 1 0 00.95-.69l1.286-3.955z" />
  </svg>
);

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  reviews,
  title,
  subtitle,
  compact = false,
}) => {
  const { language, t } = useLanguage();
  const [pageIndex, setPageIndex] = useState(0);
  const resolvedTitle = title || t('reviews_default_title', 'Verified Traveler Reviews');

  const avgRating = useMemo(() => {
    if (!reviews || reviews.length === 0) return '4.9';
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  if (!reviews || reviews.length === 0) return null;

  const pageSize = compact ? reviews.length : 3;
  const totalPages = Math.max(1, Math.ceil(reviews.length / pageSize));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const visibleReviews = compact
    ? reviews
    : reviews.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const handlePrev = () => {
    setPageIndex((prev) => (prev <= 0 ? totalPages - 1 : prev - 1));
  };

  const handleNext = () => {
    setPageIndex((prev) => (prev + 1) % totalPages);
  };

  return (
    <div className={`${styles.reviewsWrap} ${compact ? styles.compact : ''}`}>
      {/* Balanced Editorial Header + Aggregate Trust Pill */}
      <div className={styles.headerRow}>
        <div className={styles.headerLeft}>
          <span className={styles.overline}>{t('reviews_overline', 'Guest Perspectives')}</span>
          <h2 className={styles.heading}>{resolvedTitle}</h2>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          <span className={styles.goldAccentLine} aria-hidden="true" />
        </div>

        <div className={styles.headerRight}>
          <div className={styles.trustSummary}>
            <div className={styles.trustScoreRow}>
              <span className={styles.trustScore}>{avgRating}</span>
              <span className={styles.trustOutOf}>/ 5</span>
              <div className={styles.trustStars} role="img" aria-label={`${avgRating} out of 5 average rating`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <StarIcon key={n} filled />
                ))}
              </div>
            </div>
            <span className={styles.trustLabel}>
              {t('reviews_avg_rating', 'Average Rating')} · {reviews.length}{' '}
              {reviews.length === 1
                ? t('reviews_verified_single', 'Verified Review')
                : t('reviews_verified_plural', 'Verified Reviews')}
            </span>
          </div>

          {!compact && totalPages > 1 && (
            <div className={styles.carouselControls} aria-label="Review carousel controls">
              <button
                type="button"
                className={styles.carouselBtn}
                onClick={handlePrev}
                aria-label={t('reviews_prev', 'Previous reviews')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                className={styles.carouselBtn}
                onClick={handleNext}
                aria-label={t('reviews_next', 'Next reviews')}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Elevated Testimonial Cards */}
      <div className={styles.grid}>
        {visibleReviews.map((rev) => {
          const stars = Math.max(1, Math.min(5, Math.round(rev.rating || 5)));
          return (
            <article key={rev.id} className={styles.card}>
              <span className={styles.quoteWatermark} aria-hidden="true">
                “
              </span>

              <div className={styles.cardBody}>
                <div className={styles.cardTop}>
                  <div className={styles.stars} role="img" aria-label={`${stars} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <StarIcon key={n} filled={n <= stars} />
                    ))}
                  </div>
                  <span className={styles.verifiedBadge}>
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {t('reviews_verified_traveler', 'Verified Traveler')}
                  </span>
                </div>

                <p className={styles.quote}>“{rev.text}”</p>

                {rev.tourOrCruiseName && (
                  <div className={styles.tripTagWrap}>
                    <span className={styles.tripTag}>{rev.tourOrCruiseName}</span>
                  </div>
                )}
              </div>

              <div className={styles.authorRow}>
                {rev.avatar ? (
                  <img
                    {...buildResponsiveImageProps(rev.avatar, 'thumbnail')}
                    alt={rev.author}
                    className={styles.avatar}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className={styles.avatarFallback} aria-hidden="true">
                    {(rev.author || 'G').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className={styles.authorMeta}>
                  <strong className={styles.authorName}>{rev.author}</strong>
                  <span className={styles.authorSub}>
                    {[rev.location, formatLocalizedDate(rev.date, language)].filter(Boolean).join(' · ')}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination Dots */}
      {!compact && totalPages > 1 && (
        <div className={styles.dotsRow} role="tablist" aria-label="Review pages">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={idx === safePage}
              aria-label={`Page ${idx + 1}`}
              className={`${styles.dot} ${idx === safePage ? styles.dotActive : ''}`}
              onClick={() => setPageIndex(idx)}
            />
          ))}
        </div>
      )}

      {/* Subtle CTA linking to dedicated /reviews page */}
      <div className={styles.footerCtaRow}>
        <Link to="/reviews" className={styles.reviewsPageLink}>
          {t('reviews_section_cta', 'Read All Reviews & Write Yours')}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
};

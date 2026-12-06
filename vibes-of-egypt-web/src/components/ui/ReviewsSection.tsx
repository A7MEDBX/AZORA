import React from 'react';
import type { Review } from '@/types';
import styles from './ReviewsSection.module.css';

export interface ReviewsSectionProps {
  reviews: Review[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  reviews,
  title = 'Verified Traveler Reviews',
  subtitle,
  compact = false,
}) => {
  if (!reviews || reviews.length === 0) return null;

  return (
    <div className={`${styles.reviewsWrap} ${compact ? styles.compact : ''}`}>
      <div className={styles.header}>
        <span className={styles.overline}>Guest Perspectives</span>
        <h3 className={styles.heading}>{title}</h3>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>

      <div className={styles.grid}>
        {reviews.map((rev) => {
          const stars = Math.max(1, Math.min(5, Math.round(rev.rating || 5)));
          return (
            <article key={rev.id} className={styles.card}>
              <div className={styles.cardTop}>
                <div className={styles.stars} aria-label={`${stars} out of 5 stars`}>
                  {'★'.repeat(stars)}
                  {'☆'.repeat(5 - stars)}
                </div>
                {rev.date && <span className={styles.date}>{rev.date}</span>}
              </div>

              <p className={styles.quote}>“{rev.text}”</p>

              <div className={styles.authorRow}>
                {rev.avatar ? (
                  <img src={rev.avatar} alt={rev.author} className={styles.avatar} loading="lazy" />
                ) : (
                  <div className={styles.avatarFallback} aria-hidden="true">
                    {(rev.author || 'G').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className={styles.authorMeta}>
                  <strong className={styles.authorName}>{rev.author}</strong>
                  <span className={styles.authorSub}>
                    {[rev.location, rev.tourOrCruiseName].filter(Boolean).join(' • ')}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

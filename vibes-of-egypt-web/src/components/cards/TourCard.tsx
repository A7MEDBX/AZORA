import React from 'react';
import { Link } from 'react-router-dom';
import { Tour } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './Cards.module.css';

export interface TourCardProps {
  tour: Tour;
  className?: string;
  actionText?: string;
}

export const TourCard: React.FC<TourCardProps> = ({
  tour,
  className = '',
  actionText,
}) => {
  const { language, t, localizePath } = useLanguage();
  const displayTitle = getLocalizedValue(tour, 'title', language);
  const displayCategory =
    getLocalizedValue(tour, 'category', language) || t('private_tour', 'Private Tour');
  const displayBadge = getLocalizedValue(tour, 'badge', language);
  const displayDuration = getLocalizedValue(tour, 'duration', language);
  const displayDiscount = getLocalizedValue(tour, 'discount', language);
  const cityName =
    (tour.destination ? getLocalizedValue(tour.destination, 'name', language) : '') ||
    getLocalizedValue(tour, 'city', language) ||
    tour.destinationName ||
    t('card_egypt', 'Egypt');
  const brief =
    getLocalizedValue(tour, 'overview', language) ||
    getLocalizedValue(tour, 'subheadline', language) ||
    getLocalizedValue(tour, 'description', language);
  const localizedHighlights = getLocalizedList(tour, 'highlights', language);
  const localizedIncluded = getLocalizedList(tour, 'included', language);
  const highlights = (
    localizedHighlights.length > 0
      ? localizedHighlights
      : localizedIncluded.length > 0
      ? localizedIncluded
      : Array.isArray(tour.inclusions)
      ? tour.inclusions
      : []
  ).slice(0, 3);

  const buttonLabel = actionText || t('btn_view_details', 'View Details');
  const imgProps = buildResponsiveImageProps(tour.image, 'card');

  return (
    <article className={`${styles.cardShell} ${className}`}>
      <div className={styles.imageWrap}>
        <img
          {...imgProps}
          width={640}
          height={400}
          alt={displayTitle}
          className={styles.cardImg}
          loading="lazy"
          decoding="async"
        />
        <div className={styles.imageTopBar}>
          {displayBadge ? <span className={styles.badge}>{displayBadge}</span> : <span />}
          {displayDuration && (
            <span className={styles.tagTopRight}>
              <svg className={styles.tagIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>{displayDuration}</span>
            </span>
          )}
        </div>
        {displayDiscount && <span className={styles.discountBadge}>{displayDiscount}</span>}
      </div>

      <div className={styles.cardBody}>
        <div className={styles.metaRow}>
          <span className={styles.categoryTag}>{displayCategory}</span>
          <span className={styles.metaDot}>•</span>
          <span className={styles.metaItem}>
            <svg className={styles.metaSvg} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{cityName}</span>
          </span>
          {tour.rating ? (
            <span className={styles.metaRating}>
              <svg className={styles.metaSvg} viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>{tour.rating}</span>
            </span>
          ) : null}
        </div>

        <h3 className={styles.title}>{displayTitle}</h3>
        {brief && <p className={styles.description}>{brief}</p>}

        {highlights.length > 0 && (
          <div className={styles.highlightsBox}>
            <span className={styles.highlightsLabel}>
              {t('card_curated_highlights', 'Curated Highlights')}
            </span>
            <ul className={styles.highlightsList}>
              {highlights.map((h, i) => (
                <li key={i} className={styles.highlightItem}>
                  <svg className={styles.highlightIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span className={styles.highlightText}>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.cardFooter}>
          <div className={styles.priceGroup}>
            <span className={styles.priceFrom}>{t('from_price', 'From')}</span>
            <div>
              {tour.originalPrice && tour.originalPrice > tour.price && (
                <span className={styles.originalPrice}>${tour.originalPrice}</span>
              )}
              <span className={styles.priceVal}>${tour.price}</span>
              <span className={styles.pricePer}> {t('per_person_slash', '/ person')}</span>
            </div>
          </div>
          <Link to={localizePath(`/tours/${tour.slug || tour.id}`)} className={styles.cardActionBtn}>
            {buttonLabel}
          </Link>
        </div>
      </div>
    </article>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { Cruise } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './Cards.module.css';

export interface CruiseCardProps {
  cruise: Cruise;
  className?: string;
  actionText?: string;
}

export const CruiseCard: React.FC<CruiseCardProps> = ({
  cruise,
  className = '',
  actionText,
}) => {
  const { language, t, localizePath } = useLanguage();
  const displayTitle = getLocalizedValue(cruise, 'title', language);
  const vesselType =
    getLocalizedValue(cruise, 'vesselType', language) ||
    getLocalizedValue(cruise, 'cruiseType', language) ||
    cruise.type ||
    t('card_cruise_default', 'Luxury Nile Cruise');
  const displayCruiseType =
    getLocalizedValue(cruise, 'cruiseType', language) || t('nav_cruises', 'Nile Cruises');
  const displayDiscount = getLocalizedValue(cruise, 'discount', language);
  const duration =
    getLocalizedValue(cruise, 'duration', language) ||
    (cruise.durationNights
      ? `${cruise.durationNights} ${t('nights', 'Nights')}`
      : `4 ${t('nights', 'Nights')}`);
  const route = getLocalizedValue(cruise, 'route', language) || 'Luxor – Aswan';
  const brief =
    getLocalizedValue(cruise, 'lead', language) ||
    getLocalizedValue(cruise, 'description', language) ||
    t('card_cruise_brief_default', 'Exclusive luxury Nile voyage with private Egyptologist guidance.');
  const localizedHighlights = getLocalizedList(cruise, 'highlights', language);
  const localizedAmenities = getLocalizedList(cruise, 'amenities', language);
  const highlights = (
    localizedHighlights.length > 0 ? localizedHighlights : localizedAmenities
  ).slice(0, 3);
  const buttonLabel = actionText || t('btn_view_details', 'View Details');
  const imgProps = buildResponsiveImageProps(cruise.image, 'card');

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
          <span className={styles.badge}>{vesselType}</span>
          <span className={styles.tagTopRight}>
            <svg className={styles.tagIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>{duration}</span>
          </span>
        </div>
        {displayDiscount && <span className={styles.discountBadge}>{displayDiscount}</span>}
      </div>

      <div className={styles.cardBody}>
        <div className={styles.metaRow}>
          <span className={styles.categoryTag}>{displayCruiseType}</span>
          <span className={styles.metaDot}>•</span>
          <span className={styles.metaItem}>
            <svg className={styles.metaSvg} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{route}</span>
          </span>
          {cruise.rating ? (
            <span className={styles.metaRating}>
              <svg className={styles.metaSvg} viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>{cruise.rating}</span>
            </span>
          ) : null}
        </div>

        <h3 className={styles.title}>{displayTitle}</h3>
        {brief && <p className={styles.description}>{brief}</p>}

        {highlights.length > 0 && (
          <div className={styles.highlightsBox}>
            <span className={styles.highlightsLabel}>
              {t('card_vessel_highlights', 'Vessel Highlights')}
            </span>
            <ul className={styles.highlightsList}>
              {highlights.map((item, idx) => (
                <li key={idx} className={styles.highlightItem}>
                  <svg className={styles.highlightIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span className={styles.highlightText}>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.cardFooter}>
          <div className={styles.priceGroup}>
            <span className={styles.priceFrom}>{t('from_price', 'From')}</span>
            <div>
              {cruise.originalPrice && cruise.originalPrice > cruise.price && (
                <span className={styles.originalPrice}>${cruise.originalPrice}</span>
              )}
              <span className={styles.priceVal}>${cruise.price}</span>
              <span className={styles.pricePer}> {t('per_cabin', '/ cabin')}</span>
            </div>
          </div>
          <Link to={localizePath(`/nile-cruises/${cruise.slug || cruise.id}`)} className={styles.cardActionBtn}>
            {buttonLabel}
          </Link>
        </div>
      </div>
    </article>
  );
};

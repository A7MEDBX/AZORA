import React from 'react';
import { Link } from 'react-router-dom';
import { Cruise } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import styles from './Cards.module.css';

export interface CruiseCardProps {
  cruise: Cruise;
  className?: string;
  actionText?: string;
}

export const CruiseCard: React.FC<CruiseCardProps> = ({
  cruise,
  className = '',
  actionText = 'View Details',
}) => {
  const { language } = useLanguage();
  const displayTitle = getLocalizedValue(cruise, 'title', language);
  const vesselType = cruise.vesselType || cruise.type || 'Luxury Nile Cruise';
  const duration =
    cruise.duration ||
    (cruise.durationNights ? `${cruise.durationNights} Nights` : '4 Nights');
  const route = cruise.route || 'Luxor to Aswan';
  const brief =
    getLocalizedValue(cruise, 'lead', language) ||
    getLocalizedValue(cruise, 'description', language) ||
    'Exclusive luxury Nile voyage with private Egyptologist guidance.';
  const localizedHighlights = getLocalizedList(cruise, 'highlights', language);
  const localizedAmenities = getLocalizedList(cruise, 'amenities', language);
  const highlights = (
    localizedHighlights.length > 0 ? localizedHighlights : localizedAmenities
  ).slice(0, 3);

  return (
    <article className={`${styles.cardShell} ${className}`}>
      <div className={styles.imageWrap}>
        <img
          src={cruise.image}
          alt={cruise.title}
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
        {cruise.discount && <span className={styles.discountBadge}>{cruise.discount}</span>}
      </div>

      <div className={styles.cardBody}>
        <div className={styles.metaRow}>
          <span className={styles.categoryTag}>{cruise.cruiseType || 'Nile Cruise'}</span>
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
            <span className={styles.highlightsLabel}>Vessel Highlights</span>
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
            <span className={styles.priceFrom}>From</span>
            <div>
              {cruise.originalPrice && cruise.originalPrice > cruise.price && (
                <span className={styles.originalPrice}>${cruise.originalPrice}</span>
              )}
              <span className={styles.priceVal}>${cruise.price}</span>
              <span className={styles.pricePer}> / cabin</span>
            </div>
          </div>
          <Link to={`/nile-cruises/${cruise.slug || cruise.id}`} className={styles.cardActionBtn}>
            {actionText}
          </Link>
        </div>
      </div>
    </article>
  );
};

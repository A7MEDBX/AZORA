import React from 'react';
import { Link } from 'react-router-dom';
import { Destination } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './Cards.module.css';

export interface DestinationCardProps {
  destination: Destination;
  variant?: 'atlas' | 'editorial';
  className?: string;
}

export const DestinationCard: React.FC<DestinationCardProps> = ({
  destination,
  variant = 'editorial',
  className = '',
}) => {
  const { language, t, localizePath } = useLanguage();
  const displayName = getLocalizedValue(destination, 'name', language);
  const displayCategory = getLocalizedValue(destination, 'category', language);
  const displayBestTime = getLocalizedValue(destination, 'bestTimeToVisit', language);
  const highlights = getLocalizedList(destination, 'highlights', language).slice(0, 3);
  const brief =
    getLocalizedValue(destination, 'shortDescription', language) ||
    getLocalizedValue(destination, 'tagline', language) ||
    getLocalizedValue(destination, 'description', language);
  const imgProps = buildResponsiveImageProps(destination.image, 'card');

  if (variant === 'atlas') {
    return (
      <Link
        to={localizePath(`/destinations/${destination.slug || destination.id}`)}
        className={`${styles.destinationOverlayCard} ${className}`}
      >
        <img
          {...imgProps}
          width={640}
          height={400}
          alt={displayName}
          className={styles.destBgImg}
          loading="lazy"
          decoding="async"
        />
        <div className={styles.destGradientOverlay} />
        <div className={styles.destContent}>
          <span className={styles.destCategory}>{displayCategory}</span>
          <h3 className={styles.destTitle}>{displayName}</h3>
          <div className={styles.destMeta}>
            <span>
              {destination.tourCount || 0} {t('card_curated_tours', 'Curated Tours')}
            </span>
            <span>•</span>
            <span>
              {t('from_price', 'From')} ${destination.startingPrice}
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={localizePath(`/destinations/${destination.slug || destination.id}`)}
      className={`${styles.cardShell} ${className}`}
    >
      <div className={styles.imageWrap}>
        <img
          {...imgProps}
          width={640}
          height={400}
          alt={displayName}
          className={styles.cardImg}
          loading="lazy"
          decoding="async"
        />
        <div className={styles.cardOverlay} />
        <div className={styles.imageTopBar}>
          <span className={styles.badge}>{displayCategory}</span>
          {displayBestTime && (
            <span className={styles.tagTopRight}>{displayBestTime}</span>
          )}
        </div>
      </div>

      <div className={styles.cardBody}>
        <div className={styles.metaRow}>
          <span className={styles.categoryTag}>{displayCategory}</span>
          {destination.arabicName && (
            <>
              <span className={styles.metaDot}>•</span>
              <span className={styles.metaItem}>{destination.arabicName}</span>
            </>
          )}
        </div>

        <h3 className={styles.title}>{displayName}</h3>
        {brief && <p className={styles.description}>{brief}</p>}

        {highlights.length > 0 && (
          <div className={styles.highlightsBox}>
            <span className={styles.highlightsLabel}>
              {t('card_curated_highlights', 'Curated Highlights')}
            </span>
            <ul className={styles.highlightsList}>
              {highlights.map((h, idx) => (
                <li key={idx} className={styles.highlightItem}>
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
              <span className={styles.priceVal}>${destination.startingPrice || 0}</span>
              <span className={styles.pricePer}> {t('per_tour', '/ tour')}</span>
            </div>
          </div>
          <span className={styles.cardActionBtn}>
            {destination.tourCount || 0} {t('card_tours_arrow', 'Tours →')}
          </span>
        </div>
      </div>
    </Link>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { PackageTour } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './Cards.module.css';

export interface PackageCardProps {
  pkg: PackageTour;
  className?: string;
  actionText?: string;
}

export const PackageCard: React.FC<PackageCardProps> = ({
  pkg,
  className = '',
  actionText,
}) => {
  const { language, t, localizePath } = useLanguage();
  const displayTitle = getLocalizedValue(pkg, 'title', language);
  const displayCategory =
    getLocalizedValue(pkg, 'category', language) || t('card_package_default', 'Package');
  const displayBadge = getLocalizedValue(pkg, 'badge', language);
  const displayDiscount = getLocalizedValue(pkg, 'discount', language);
  const route =
    getLocalizedValue(pkg, 'route', language) ||
    (Array.isArray(pkg.destinationDetails) && pkg.destinationDetails.length > 0
      ? pkg.destinationDetails.map((d) => getLocalizedValue(d, 'name', language)).join(' • ')
      : Array.isArray(pkg.destinationsCovered) && pkg.destinationsCovered.length > 0
      ? pkg.destinationsCovered.join(' • ')
      : 'Cairo • Luxor • Aswan');
  const duration =
    getLocalizedValue(pkg, 'duration', language) ||
    `${pkg.durationDays || 8} ${t('days', 'Days')}`;
  const brief =
    getLocalizedValue(pkg, 'overview', language) ||
    getLocalizedValue(pkg, 'description', language);
  const highlights = getLocalizedList(pkg, 'highlights', language).slice(0, 3);
  const buttonLabel = actionText || t('btn_view_details', 'View Details');
  const imgProps = buildResponsiveImageProps(pkg.image, 'card');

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
          <span className={styles.tagTopRight}>
            <svg className={styles.tagIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{duration}</span>
          </span>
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
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{route}</span>
          </span>
          {pkg.rating ? (
            <span className={styles.metaRating}>
              <svg className={styles.metaSvg} viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>{pkg.rating}</span>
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
              {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                <span className={styles.originalPrice}>${pkg.originalPrice}</span>
              )}
              <span className={styles.priceVal}>${pkg.price}</span>
              <span className={styles.pricePer}> {t('per_person_slash', '/ person')}</span>
            </div>
          </div>
          <Link to={localizePath(`/packages/${pkg.slug || pkg.id}`)} className={styles.cardActionBtn}>
            {buttonLabel}
          </Link>
        </div>
      </div>
    </article>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import type { DestinationSummary } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './LinkedDestinationsSection.module.css';

export interface LinkedDestinationsSectionProps {
  destinations?: DestinationSummary[];
  fallbackNames?: string[];
  title?: string;
}

export const LinkedDestinationsSection: React.FC<LinkedDestinationsSectionProps> = ({
  destinations,
  fallbackNames,
  title,
}) => {
  const { language, t } = useLanguage();
  const hasDetails = Array.isArray(destinations) && destinations.length > 0;
  const hasFallback = !hasDetails && Array.isArray(fallbackNames) && fallbackNames.length > 0;

  if (!hasDetails && !hasFallback) return null;

  const headingText = title || t('linked_destinations_title', 'Linked Destinations');

  return (
    <div className={styles.wrap}>
      <h3 className={styles.heading}>{headingText}</h3>

      {hasDetails ? (
        <div className={styles.grid}>
          {destinations.map((dest) => {
            const destName = getLocalizedValue(dest, 'name', language);
            const destCategory = getLocalizedValue(dest, 'category', language);
            return (
              <Link
                key={dest.id || dest.slug}
                to={`/destinations/${dest.slug}`}
                className={styles.destCard}
              >
                {dest.image ? (
                  <img
                    {...buildResponsiveImageProps(dest.image, 'thumbnail')}
                    alt={destName}
                    className={styles.thumb}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className={styles.thumbPlaceholder}>📍</div>
                )}
                <div className={styles.info}>
                  {destCategory && <span className={styles.category}>{destCategory}</span>}
                  <strong className={styles.name}>{destName}</strong>
                  <span className={styles.cta}>
                    {t('linked_explore_destination', 'Explore Destination →')}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className={styles.chips}>
          {(fallbackNames || []).map((name, idx) => (
            <span key={idx} className={styles.chip}>
              📍 {name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

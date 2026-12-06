import React from 'react';
import { Link } from 'react-router-dom';
import type { DestinationSummary } from '@/types';
import styles from './LinkedDestinationsSection.module.css';

export interface LinkedDestinationsSectionProps {
  destinations?: DestinationSummary[];
  fallbackNames?: string[];
  title?: string;
}

export const LinkedDestinationsSection: React.FC<LinkedDestinationsSectionProps> = ({
  destinations,
  fallbackNames,
  title = 'Linked Destinations',
}) => {
  const hasDetails = Array.isArray(destinations) && destinations.length > 0;
  const hasFallback = !hasDetails && Array.isArray(fallbackNames) && fallbackNames.length > 0;

  if (!hasDetails && !hasFallback) return null;

  return (
    <div className={styles.wrap}>
      <h3 className={styles.heading}>{title}</h3>

      {hasDetails ? (
        <div className={styles.grid}>
          {destinations.map((dest) => (
            <Link
              key={dest.id || dest.slug}
              to={`/destinations/${dest.slug}`}
              className={styles.destCard}
            >
              {dest.image ? (
                <img src={dest.image} alt={dest.name} className={styles.thumb} loading="lazy" />
              ) : (
                <div className={styles.thumbPlaceholder}>📍</div>
              )}
              <div className={styles.info}>
                {dest.category && <span className={styles.category}>{dest.category}</span>}
                <strong className={styles.name}>{dest.name}</strong>
                <span className={styles.cta}>Explore Destination →</span>
              </div>
            </Link>
          ))}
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

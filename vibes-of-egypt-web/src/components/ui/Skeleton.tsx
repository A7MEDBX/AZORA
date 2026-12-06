import React from 'react';
import styles from './Skeleton.module.css';

export interface CardGridSkeletonProps {
  count?: number;
  columns?: 2 | 3 | 4;
}

export const CardGridSkeleton: React.FC<CardGridSkeletonProps> = ({
  count = 6,
  columns = 3,
}) => {
  const gridClass =
    columns === 4
      ? styles.grid4
      : columns === 2
      ? styles.grid2
      : styles.grid3;

  return (
    <div className={`${styles.grid} ${gridClass}`} aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className={styles.card}>
          <div className={`${styles.shimmer} ${styles.cardImage}`} />
          <div className={styles.cardBody}>
            <div className={`${styles.shimmer} ${styles.lineShort}`} />
            <div className={`${styles.shimmer} ${styles.lineTitle}`} />
            <div className={`${styles.shimmer} ${styles.lineFull}`} />
            <div className={`${styles.shimmer} ${styles.lineMedium}`} />
            <div className={styles.cardFooter}>
              <div className={`${styles.shimmer} ${styles.priceBlock}`} />
              <div className={`${styles.shimmer} ${styles.btnBlock}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const HorizontalCardSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className={styles.horizontalStack} aria-busy="true" aria-label="Loading catalog">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className={styles.rowCard}>
        <div className={`${styles.shimmer} ${styles.rowMedia}`} />
        <div className={styles.cardBody}>
          <div className={`${styles.shimmer} ${styles.lineShort}`} />
          <div className={`${styles.shimmer} ${styles.lineTitle}`} />
          <div className={`${styles.shimmer} ${styles.lineFull}`} />
          <div className={styles.cardFooter}>
            <div className={`${styles.shimmer} ${styles.priceBlock}`} />
            <div className={`${styles.shimmer} ${styles.btnBlock}`} />
          </div>
        </div>
      </div>
    ))}
  </div>
);

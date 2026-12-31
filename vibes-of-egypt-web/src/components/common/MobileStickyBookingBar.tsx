import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import styles from './MobileStickyBookingBar.module.css';

export interface MobileStickyBookingBarProps {
  overline: string;
  price?: number;
  priceUnit?: string;
  fallbackText?: string;
  ctaLabel: string;
  ctaTo: string;
}

/**
 * Mobile-only sticky summary & inquiry CTA bar for detail pages (<= 960px),
 * coordinating cleanly with FloatingActions via --voe-sticky-bar-h so nothing overlaps.
 */
export const MobileStickyBookingBar: React.FC<MobileStickyBookingBarProps> = ({
  overline,
  price,
  priceUnit,
  fallbackText,
  ctaLabel,
  ctaTo,
}) => {
  const { localizePath } = useLanguage();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.setProperty('--voe-sticky-bar-h', '74px');
    return () => {
      document.documentElement.style.removeProperty('--voe-sticky-bar-h');
    };
  }, []);

  return (
    <div className={styles.bar} role="region" aria-label={ctaLabel}>
      <div className={styles.priceCol}>
        <span className={styles.overline}>{overline}</span>
        <div className={styles.priceLine}>
          {typeof price === 'number' && price > 0 ? (
            <>
              <span className={styles.priceVal}>${price}</span>
              {priceUnit && <span className={styles.priceUnit}>{priceUnit}</span>}
            </>
          ) : (
            <span className={styles.priceVal}>{fallbackText || overline}</span>
          )}
        </div>
      </div>

      <Link to={localizePath(ctaTo)} className={styles.ctaBtn}>
        {ctaLabel}
      </Link>
    </div>
  );
};

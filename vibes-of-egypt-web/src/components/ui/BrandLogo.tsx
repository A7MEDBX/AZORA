import React from 'react';
import { Link } from 'react-router-dom';
import styles from './UI.module.css';

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  theme?: 'light' | 'dark';
  tagline?: string;
  className?: string;
  to?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  theme = 'light',
  className = '',
  to = '/',
}) => {
  const logoSizeClass =
    size === 'sm' ? styles.brandLogoImgSm : size === 'lg' ? styles.brandLogoImgLg : styles.brandLogoImgMd;
  const isDarkText = theme === 'dark';

  return (
    <Link
      to={to}
      className={`${styles.brandLogo} ${className}`}
      aria-label="Vibes of Egypt — Travel & Tours"
    >
      <img
        src="/images/brand/vibes-of-egypt-logo.png"
        alt="Vibes of Egypt"
        className={`${styles.brandLogoImg} ${logoSizeClass}`}
        decoding="async"
      />
      <span className={`${styles.brandLogoName} ${isDarkText ? styles.brandTitleDark : ''}`}>
        VIBES OF EGYPT
      </span>
    </Link>
  );
};

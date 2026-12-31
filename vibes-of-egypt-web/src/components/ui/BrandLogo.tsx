import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import styles from './UI.module.css';

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  theme?: 'light' | 'dark';
  tagline?: string;
  className?: string;
  to?: string;
}

const LOGO_DIMENSIONS = {
  sm: { width: 87, height: 58 },
  md: { width: 111, height: 74 },
  lg: { width: 132, height: 88 },
} as const;

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  theme = 'light',
  className = '',
  to = '/',
}) => {
  const { localizePath } = useLanguage();
  const logoSizeClass =
    size === 'sm' ? styles.brandLogoImgSm : size === 'lg' ? styles.brandLogoImgLg : styles.brandLogoImgMd;
  const isDarkText = theme === 'dark';
  const dims = LOGO_DIMENSIONS[size];

  return (
    <Link
      to={localizePath(to)}
      className={`${styles.brandLogo} ${className}`}
      aria-label="Vibes of Egypt — Travel & Tours"
    >
      <picture>
        <source
          type="image/webp"
          srcSet="/images/brand/vibes-of-egypt-logo-120.webp 120w, /images/brand/vibes-of-egypt-logo-240.webp 240w"
          sizes="(max-width: 640px) 60px, 112px"
        />
        <img
          src="/images/brand/vibes-of-egypt-logo.png"
          alt=""
          aria-hidden="true"
          width={dims.width}
          height={dims.height}
          className={`${styles.brandLogoImg} ${logoSizeClass}`}
          decoding="async"
        />
      </picture>
      <span className={`${styles.brandLogoName} ${isDarkText ? styles.brandTitleDark : ''}`}>
        VIBES OF EGYPT
      </span>
    </Link>
  );
};

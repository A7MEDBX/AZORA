import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { BrandLogo } from '@/components/ui/BrandLogo';
import styles from './BrandInfoDrawer.module.css';

interface BrandInfoDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const ALL_SOCIAL_LINKS = [
  {
    name: 'Facebook',
    href: 'https://www.facebook.com/share/19zvccL6kF/?mibextid=wwXIfr',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/vibesofegypt2026?hvrq=MXRwNzMxMW4wOHA=',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    href: 'https://tiktok.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    ),
  },
  {
    name: 'X',
    href: 'https://x.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://linkedin.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
  {
    name: 'Viator',
    href: 'https://www.viator.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4.2 6h3.5l4.3 10.6L16.3 6h3.5L13.7 20h-3.4L4.2 6z" />
        <circle cx="12" cy="4.2" r="1.7" />
      </svg>
    ),
  },
  {
    name: 'Tripadvisor',
    href: 'https://www.tripadvisor.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 8.5c2.6-2 5.9-3 9.5-3s6.9 1 9.5 3" />
        <circle cx="7.2" cy="13.5" r="4.2" />
        <circle cx="16.8" cy="13.5" r="4.2" />
        <circle cx="7.2" cy="13.5" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="16.8" cy="13.5" r="1.4" fill="currentColor" stroke="none" />
        <path d="M10.7 16.4 12 18.6l1.3-2.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: 'GetYourGuide',
    href: 'https://www.getyourguide.com',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z" />
        <path d="M14.3 9.8h-2.5v1.6h1.2a1.8 1.8 0 1 1-.6-2.4" />
      </svg>
    ),
  },
];

export const BrandInfoDrawer: React.FC<BrandInfoDrawerProps> = ({ isOpen, onClose }) => {
  const { t, localizePath } = useLanguage();
  const panelRef = useRef<HTMLElement>(null);

  useFocusTrap(panelRef, isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className={styles.brandDrawerBackdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="About Vibes of Egypt"
    >
      <aside ref={panelRef} className={styles.brandDrawerPanel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.brandDrawerHeader}>
          <BrandLogo tagline={t('hero_badge', 'Curated Egyptian Luxury')} />
          <button
            type="button"
            className={styles.brandDrawerClose}
            onClick={onClose}
            aria-label="Close panel"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className={styles.brandDrawerBody}>
          <span className={styles.brandDrawerOverline}>Who We Are</span>
          <h3 className={styles.brandDrawerTitle}>Curated Luxury Journeys Across Timeless Egypt</h3>
          <p className={styles.brandDrawerText}>
            {t(
              'footer_about_text',
              'Vibes of Egypt crafts private Egyptologist-led tours, luxury Nile Dahabiya charters, and tailor-made journeys across timeless Egypt — combining five-star hospitality, seamless VIP care, and authentic local insight.'
            )}
          </p>

          <div className={styles.brandDrawerActionButtons}>
            <Link to={localizePath('/about')} onClick={onClose} className={styles.brandDrawerPillBtn}>
              {t('nav_about', 'About Us')}
            </Link>
            <Link to={localizePath('/reviews')} onClick={onClose} className={styles.brandDrawerPillBtn}>
              {t('nav_reviews', 'Guest Reviews')}
            </Link>
            <Link to={localizePath('/contact')} onClick={onClose} className={styles.brandDrawerPillBtn}>
              {t('nav_contact', 'Contact Us')}
            </Link>
            <Link to={localizePath('/privacy-policy')} onClick={onClose} className={styles.brandDrawerPillBtnAccent}>
              {t('footer_privacy', 'Privacy Policy')}
            </Link>
            <Link to={localizePath('/cancellation-policy')} onClick={onClose} className={styles.brandDrawerPillBtnAccent}>
              {t('footer_cancellation', 'Cancellation Policy')}
            </Link>
          </div>

          <div className={styles.brandDrawerSocialSection}>
            <span className={styles.brandDrawerOverline}>Follow &amp; Explore Us Everywhere</span>
            <div className={styles.brandDrawerSocialGrid} aria-label="All Social Media & Travel Platforms">
              {ALL_SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.brandDrawerSocialItem}
                  aria-label={item.name}
                  title={item.name}
                >
                  <span className={styles.brandDrawerSocialIcon}>{item.icon}</span>
                  <span className={styles.brandDrawerSocialLabel}>{item.name}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container, Button, BrandLogo } from '@/components/ui';
import { Navigation } from './Navigation';
import { LanguageSelector } from './LanguageSelector';
import { SearchOverlay } from './SearchOverlay';
import { MobileNavigation } from './MobileNavigation';
import styles from './Navigation.module.css';

export const Header: React.FC = () => {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ''}`}>
        {/* Top Contact & Trust Utility Bar */}
        <div className={`${styles.topBar} ${scrolled ? styles.topBarHidden : ''}`}>
          <Container size="standard" className={styles.topBarInner}>
            <div className={styles.topBarLeft}>
              <a href="tel:+201001234567" className={styles.topBarLink}>
                <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span>+20 100 123 4567</span>
              </a>

              <a
                href="https://wa.me/201001234567"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.topBarLink}
              >
                <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
                <span>WhatsApp</span>
              </a>

              <a
                href="mailto:concierge@vibesofegypt.com"
                className={`${styles.topBarLink} ${styles.topBarEmail}`}
              >
                <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span>concierge@vibesofegypt.com</span>
              </a>
            </div>

            <div className={styles.topBarRight}>
              <div className={styles.topBarSocials}>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialCircle}
                  aria-label="Facebook"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialCircle}
                  aria-label="Instagram"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialCircle}
                  aria-label="YouTube"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
                  </svg>
                </a>
              </div>

              <span className={styles.topBarDivider} aria-hidden="true" />

              <a
                href="https://www.tripadvisor.com"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.tripadvisorBadge}
              >
                <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="7.5" cy="13.5" r="3.5" />
                  <circle cx="16.5" cy="13.5" r="3.5" />
                  <circle cx="7.5" cy="13.5" r="1" fill="currentColor" />
                  <circle cx="16.5" cy="13.5" r="1" fill="currentColor" />
                  <path d="M3 10c2.5-2 6-3 9-3s6.5 1 9 3" />
                  <path d="m12 16-1.5 2h3L12 16z" />
                </svg>
                <span>Reviewed on Tripadvisor</span>
              </a>
            </div>
          </Container>
        </div>

        <Container size="standard" className={styles.headerInner}>
          {/* Brand Logo with Egyptian Emblem */}
          <BrandLogo tagline={t('hero_badge', 'Curated Egyptian Luxury')} />

          {/* Modular Desktop Navigation */}
          <Navigation />

          {/* Right Header Actions */}
          <div className={styles.headerActions}>
            {/* Global Search Trigger */}
            <button
              type="button"
              className={styles.searchTriggerBtn}
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </button>

            {/* Language Selector Dropdown */}
            <LanguageSelector />

            {/* Plan Journey Primary CTA */}
            <Button to="/plan-your-trip" variant="primary" size="sm" className={styles.planBtnDesktop}>
              {t('btn_plan_trip', 'Plan Your Journey')}
            </Button>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              className={styles.mobileToggle}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <span className={styles.hamburgerBar} />
              <span className={styles.hamburgerBar} />
              <span className={styles.hamburgerBar} />
            </button>
          </div>
        </Container>
      </header>

      {/* Accessible Mobile Drawer Navigation */}
      <MobileNavigation
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* Full-screen Search Overlay */}
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

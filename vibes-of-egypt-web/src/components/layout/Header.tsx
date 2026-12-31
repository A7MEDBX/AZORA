import React, { Suspense, lazy, useState, useEffect } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Navigation } from './Navigation';
import { LanguageSelector } from './LanguageSelector';
import styles from './Navigation.module.css';

const MobileNavigation = lazy(() =>
  import('./MobileNavigation').then((m) => ({ default: m.MobileNavigation }))
);
const SearchOverlay = lazy(() =>
  import('./SearchOverlay').then((m) => ({ default: m.SearchOverlay }))
);
const BrandInfoDrawer = lazy(() =>
  import('./BrandInfoDrawer').then((m) => ({ default: m.BrandInfoDrawer }))
);

export const Header: React.FC = () => {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [brandInfoOpen, setBrandInfoOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const next = window.scrollY > 30;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ''}`}>
        {/* Permanently Fixed Top Contact & Social Bar */}
        <div className={styles.topBar}>
          <Container size="wide">
            <div className={styles.topBarInner}>
              <div className={styles.topBarLeft}>
                <a href="mailto:info@vibesofegypt.com" className={styles.topBarLink}>
                  <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <span>info@vibesofegypt.com</span>
                </a>

                <a href="tel:+201010004831" className={styles.topBarLink}>
                  <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>+20 10 1000 4831</span>
                </a>
              </div>

              <div className={styles.topBarRight}>
                <div className={styles.topBarSocials}>
                  <a href="https://www.facebook.com/share/19zvccL6kF/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="Facebook" title="Facebook">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                    </svg>
                  </a>
                  <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="TikTok" title="TikTok">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                    </svg>
                  </a>
                  <a href="https://www.instagram.com/vibesofegypt2026?hvrq=MXRwNzMxMW4wOHA=" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="Instagram" title="Instagram">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>
                  <a href="https://x.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="X" title="X (Twitter)">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </Container>
        </div>

        <Container size="wide" className={styles.headerInner}>
          {/* Brand Logo with Egyptian Emblem */}
          <BrandLogo tagline={t('hero_badge', 'Curated Egyptian Luxury')} className={styles.headerBrand} />

          {/* Modular Desktop Navigation */}
          <Navigation />

          {/* Right Header Actions */}
          <div className={styles.headerActions}>
            {/* Global Search Trigger */}
            <button
              type="button"
              className={styles.searchTriggerBtn}
              onClick={() => setSearchOpen(true)}
              aria-label={t('nav_search', 'Search')}
            >
              <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </button>

            {/* Who We Are & All Socials Drawer Trigger */}
            <button
              type="button"
              className={styles.brandInfoTriggerBtn}
              onClick={() => setBrandInfoOpen(true)}
              aria-label="Who we are and social media"
              aria-expanded={brandInfoOpen}
              title="Who We Are & Social Media"
            >
              <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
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
              aria-label={t('nav_open_menu', 'Open navigation')}
            >
              <span className={styles.hamburgerBar} />
              <span className={styles.hamburgerBar} />
              <span className={styles.hamburgerBar} />
            </button>
          </div>
        </Container>
      </header>

      {/* Accessible Mobile Drawer Navigation (lazy-loaded on first open) */}
      {mobileMenuOpen && (
        <Suspense fallback={null}>
          <MobileNavigation
            isOpen={mobileMenuOpen}
            onClose={() => setMobileMenuOpen(false)}
            onOpenSearch={() => setSearchOpen(true)}
          />
        </Suspense>
      )}

      {/* Full-screen Search Overlay (lazy-loaded on first open) */}
      {searchOpen && (
        <Suspense fallback={null}>
          <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}

      {/* Who We Are & All Socials Drawer (lazy-loaded on first open) */}
      {brandInfoOpen && (
        <Suspense fallback={null}>
          <BrandInfoDrawer isOpen={brandInfoOpen} onClose={() => setBrandInfoOpen(false)} />
        </Suspense>
      )}
    </>
  );
};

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
        {/* Permanently Fixed Top Contact & Social Bar */}
        <div className={styles.topBar}>
          <Container size="standard">
            <div className={styles.topBarInner}>
              <div className={styles.topBarLeft}>
                <a href="mailto:booking@egyptvibes.com" className={styles.topBarLink}>
                  <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <span>booking@egyptvibes.com</span>
                </a>

                <a href="tel:+201010329152" className={styles.topBarLink}>
                  <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>+20 10 103 29 152</span>
                </a>
              </div>

              <div className={styles.topBarRight}>
                <div className={styles.topBarSocials}>
                  <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="Facebook">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                    </svg>
                  </a>
                  <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="Instagram">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>
                  <a href="https://x.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="X">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                  <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="LinkedIn">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
                    </svg>
                  </a>
                  <a href="https://snapchat.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="Snapchat">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.206 2c-3.31 0-5.41 2.028-5.41 5.368 0 .746.082 1.54.15 2.012-.298.12-.644.178-.955.178-.395 0-.772-.13-1.08-.235-.148-.05-.298-.075-.44-.075-.543 0-1.01.366-1.01.855 0 .446.37.752 1.077.988.78.26 1.524.51 1.664.96.083.268-.13.86-.534 1.54-.84 1.416-2.164 2.387-3.44 2.607-.326.056-.56.286-.56.572 0 .48.556.82 1.694 1.044.14.03.248.295.324.6.086.345.222.893.758.893.26 0 .566-.07.94-.148.464-.098 1.04-.22 1.758-.22.64 0 1.25.19 1.91.576.64.374 1.364.796 2.354.796s1.714-.422 2.354-.796c.66-.386 1.27-.576 1.91-.576.718 0 1.294.122 1.758.22.374.078.68.148.94.148.536 0 .672-.548.758-.893.076-.305.184-.57.324-.6 1.138-.224 1.694-.564 1.694-1.044 0-.286-.234-.516-.56-.572-1.276-.22-2.6-1.19-3.44-2.607-.404-.68-.617-1.272-.534-1.54.14-.45.884-.7 1.664-.96.707-.236 1.077-.542 1.077-.988 0-.49-.467-.855-1.01-.855-.142 0-.292.025-.44.075-.308.105-.685.235-1.08.235-.31 0-.657-.058-.955-.178.068-.472.15-1.266.15-2.012C17.616 4.028 15.516 2 12.206 2z" />
                    </svg>
                  </a>
                  <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="TikTok">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                    </svg>
                  </a>
                  <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="YouTube">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </a>
                  <a href="https://wa.me/201010329152" target="_blank" rel="noopener noreferrer" className={styles.socialIconLink} aria-label="WhatsApp">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                  </a>
                </div>
              </div>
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
              aria-label={t('nav_search', 'Search')}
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
              aria-label={t('nav_open_menu', 'Open navigation')}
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

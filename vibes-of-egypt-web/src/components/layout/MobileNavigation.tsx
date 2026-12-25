import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { DESTINATIONS_MEGA_MENU, TOURS_MEGA_MENU } from '@/data/navigation';
import { BrandLogo } from '@/components/ui';
import styles from './Navigation.module.css';

export interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({
  isOpen,
  onClose,
  onOpenSearch,
}) => {
  const { t } = useLanguage();
  const [destOpen, setDestOpen] = useState(false);
  const [toursOpen, setToursOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setDestOpen(false);
      setToursOpen(false);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={styles.mobileDrawerOverlay}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className={styles.mobileDrawer}>
        <div className={styles.drawerHeader}>
          <BrandLogo
            size="sm"
            tagline={t('hero_badge', 'Curated Egyptian Luxury')}
            className={styles.drawerBrand}
          />
          <button
            type="button"
            className={styles.drawerCloseBtn}
            onClick={onClose}
            aria-label={t('nav_close_menu', 'Close navigation')}
          >
            ✕
          </button>
        </div>

        {/* Quick Search in Drawer */}
        <div className={styles.drawerSearch}>
          <button
            type="button"
            className={styles.drawerSearchInput}
            onClick={() => {
              onClose();
              onOpenSearch();
            }}
            style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <span>🔍</span>
            <span style={{ color: 'var(--color-gray-400)' }}>
              {t('nav_mobile_search_placeholder', 'Search Egypt journeys...')}
            </span>
          </button>
        </div>

        <nav className={styles.drawerNavLinks}>
          <Link to="/" className={styles.drawerLink} onClick={onClose}>
            {t('nav_home', 'Home')}
          </Link>

          {/* Destinations Expandable */}
          <div>
            <button
              type="button"
              className={styles.drawerLink}
              onClick={() => setDestOpen(!destOpen)}
              aria-expanded={destOpen}
            >
              <span>{t('nav_destinations', 'Destinations')}</span>
              <span style={{ transform: destOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                ▾
              </span>
            </button>
            {destOpen && (
              <div className={styles.drawerSubmenu}>
                <Link to="/destinations" className={styles.drawerSubItem} onClick={onClose}>
                  ★ {t('nav_mobile_all_destinations', 'All 19 Destinations Atlas')}
                </Link>
                {DESTINATIONS_MEGA_MENU.columns.flatMap(c => c.items).slice(0, 6).map((item, idx) => (
                  <Link key={idx} to={item.href} className={styles.drawerSubItem} onClick={onClose}>
                    {item.labelKey ? t(item.labelKey, item.label) : item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Tours & Packages Expandable */}
          <div>
            <button
              type="button"
              className={styles.drawerLink}
              onClick={() => setToursOpen(!toursOpen)}
              aria-expanded={toursOpen}
            >
              <span>{t('nav_tours_packages', 'Tours & Packages')}</span>
              <span style={{ transform: toursOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                ▾
              </span>
            </button>
            {toursOpen && (
              <div className={styles.drawerSubmenu}>
                <Link to="/tours" className={styles.drawerSubItem} onClick={onClose}>
                  ★ {t('nav_mobile_all_tours', 'All Private Day Tours')}
                </Link>
                <Link to="/packages" className={styles.drawerSubItem} onClick={onClose}>
                  ★ {t('nav_mobile_all_packages', 'Multi-Day Signature Packages')}
                </Link>
                {TOURS_MEGA_MENU.columns.flatMap(c => c.items).slice(0, 5).map((item, idx) => (
                  <Link key={idx} to={item.href} className={styles.drawerSubItem} onClick={onClose}>
                    {item.labelKey ? t(item.labelKey, item.label) : item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link to="/packages" className={styles.drawerLink} onClick={onClose}>
            {t('nav_packages', 'Packages')}
          </Link>

          <Link to="/nile-cruises" className={styles.drawerLink} onClick={onClose}>
            {t('nav_cruises', 'Nile Cruises')}
          </Link>

          <Link to="/experiences" className={styles.drawerLink} onClick={onClose}>
            {t('nav_experiences', 'Experiences')}
          </Link>

          <Link to="/filter" className={styles.drawerLink} onClick={onClose}>
            {t('nav_filter', 'Filter')}
          </Link>

          <Link to="/special-offers" className={styles.drawerLink} onClick={onClose}>
            {t('nav_offers', 'Special Offers')}
          </Link>

          <Link to="/travel-tips" className={styles.drawerLink} onClick={onClose}>
            {t('nav_travel_tips', 'Travel & Tips')}
          </Link>

          <Link to="/about" className={styles.drawerLink} onClick={onClose}>
            {t('nav_about', 'About Us')}
          </Link>

          <Link to="/contact" className={styles.drawerLink} onClick={onClose}>
            {t('nav_contact_concierge', 'Contact Concierge')}
          </Link>
        </nav>

        <div className={styles.drawerActions}>
          <div className={styles.drawerContactBar}>
            <a href="tel:+201010004831" className={styles.drawerContactLink}>
              <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <span>+20 10 1000 4831</span>
            </a>
            <a href="mailto:booking@egyptvibes.com" className={styles.drawerContactLink}>
              <svg className={styles.topBarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              <span>booking@egyptvibes.com</span>
            </a>
          </div>
          <Link
            to="/plan-your-trip"
            className={styles.drawerLink}
            style={{
              textAlign: 'center',
              justifyContent: 'center',
              background: 'var(--color-egyptian-gold)',
              color: 'var(--color-midnight-black)',
              borderRadius: '9999px',
              padding: '0.85rem',
              fontWeight: 700,
              borderBottom: 'none',
            }}
            onClick={onClose}
          >
            {t('btn_plan_trip', 'Plan Your Journey')}
          </Link>
        </div>
      </div>
    </div>
  );
};

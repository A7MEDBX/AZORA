import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { stripLocalePrefix } from '@/config/seo';
import {
  MAIN_NAV_ITEMS,
  DESTINATIONS_MEGA_MENU,
  TOURS_MEGA_MENU,
  NILE_EXPERIENCES_ITEMS,
} from '@/data/navigation';
import { MegaMenu } from './MegaMenu';
import styles from './Navigation.module.css';

export interface NavigationProps {
  className?: string;
}

type DropdownKey = 'destinations' | 'tours' | 'nile-experiences' | null;

export const Navigation: React.FC<NavigationProps> = ({ className = '' }) => {
  const { t, localizePath } = useLanguage();
  const { pathname: rawPathname } = useLocation();
  const pathname = stripLocalePrefix(rawPathname);

  const [activeMenu, setActiveMenu] = useState<DropdownKey>(null);
  const navRef = useRef<HTMLElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = (menu: Exclude<DropdownKey, null>) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveMenu(menu);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setActiveMenu(null);
    }, 200);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const renderChevron = (isOpen: boolean) => (
    <svg
      className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
      viewBox="0 0 20 20"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
        clipRule="evenodd"
      />
    </svg>
  );

  return (
    <nav ref={navRef} className={`${styles.navDesktop} ${className}`} aria-label="Main Navigation">
      {MAIN_NAV_ITEMS.map((item) => {
        const isActive =
          item.id === 'nile-experiences'
            ? pathname.startsWith('/nile-cruises') || pathname.startsWith('/experiences')
            : item.href === '/'
            ? pathname === '/'
            : pathname.startsWith(item.href);

        if (item.id === 'destinations') {
          const isMenuOpen = activeMenu === 'destinations';
          return (
            <div
              key={item.id}
              className={styles.dropdownGroup}
              onMouseEnter={() => handleMouseEnter('destinations')}
              onMouseLeave={handleMouseLeave}
            >
              <Link
                to={localizePath(item.href)}
                className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
                onClick={() => setActiveMenu(null)}
                aria-expanded={isMenuOpen}
                aria-haspopup="true"
              >
                <span>{t(item.labelKey, item.defaultLabel)}</span>
                {renderChevron(isMenuOpen)}
              </Link>
              <MegaMenu
                config={DESTINATIONS_MEGA_MENU}
                isOpen={isMenuOpen}
                onClose={() => setActiveMenu(null)}
              />
            </div>
          );
        }

        if (item.id === 'tours') {
          const isMenuOpen = activeMenu === 'tours';
          return (
            <div
              key={item.id}
              className={styles.dropdownGroup}
              onMouseEnter={() => handleMouseEnter('tours')}
              onMouseLeave={handleMouseLeave}
            >
              <Link
                to={localizePath(item.href)}
                className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
                onClick={() => setActiveMenu(null)}
                aria-expanded={isMenuOpen}
                aria-haspopup="true"
              >
                <span>{t(item.labelKey, item.defaultLabel)}</span>
                {renderChevron(isMenuOpen)}
              </Link>
              <MegaMenu
                config={TOURS_MEGA_MENU}
                isOpen={isMenuOpen}
                onClose={() => setActiveMenu(null)}
              />
            </div>
          );
        }

        if (item.id === 'nile-experiences') {
          const isMenuOpen = activeMenu === 'nile-experiences';
          return (
            <div
              key={item.id}
              className={styles.dropdownGroup}
              onMouseEnter={() => handleMouseEnter('nile-experiences')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                type="button"
                className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
                onClick={() => setActiveMenu(isMenuOpen ? null : 'nile-experiences')}
                aria-expanded={isMenuOpen}
                aria-haspopup="true"
              >
                <span>{t(item.labelKey, item.defaultLabel)}</span>
                {renderChevron(isMenuOpen)}
              </button>

              {isMenuOpen && (
                <div className={styles.compactDropdown} role="menu">
                  {NILE_EXPERIENCES_ITEMS.map((sub) => (
                    <Link
                      key={sub.href}
                      to={localizePath(sub.href)}
                      className={styles.compactDropdownItem}
                      onClick={() => setActiveMenu(null)}
                      role="menuitem"
                    >
                      <span className={styles.compactDropdownTitle}>
                        {sub.labelKey ? t(sub.labelKey, sub.label) : sub.label}
                      </span>
                      {sub.description && (
                        <span className={styles.compactDropdownDesc}>
                          {sub.descKey ? t(sub.descKey, sub.description) : sub.description}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        }

        return (
          <Link
            key={item.id}
            to={localizePath(item.href)}
            className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
          >
            {t(item.labelKey, item.defaultLabel)}
          </Link>
        );
      })}
    </nav>
  );
};

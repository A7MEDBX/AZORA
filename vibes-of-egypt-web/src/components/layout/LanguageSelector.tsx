import React, { useState, useRef, useEffect } from 'react';
import { Link, useInRouterContext, useLocation } from 'react-router-dom';
import { useLanguage, LANGUAGES } from '@/context/LanguageContext';
import type { SupportedLanguage } from '@/config/languages';
import { localizePath } from '@/config/seo';
import styles from './Navigation.module.css';

const FlagIcon: React.FC<{ code: SupportedLanguage; className?: string }> = ({ code, className }) => {
  switch (code) {
    case 'en': // United Kingdom
      return (
        <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
          <rect width="60" height="40" fill="#012169" />
          <path d="M0 0L60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
          <path d="M0 0L60 40M60 0L0 40" stroke="#C8102E" strokeWidth="4" />
          <path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="12" />
          <path d="M30 0V40M0 20H60" stroke="#C8102E" strokeWidth="7" />
        </svg>
      );
    case 'ar': // Egypt
      return (
        <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
          <rect width="60" height="13.34" fill="#CE1126" />
          <rect y="13.33" width="60" height="13.34" fill="#FFFFFF" />
          <rect y="26.66" width="60" height="13.34" fill="#000000" />
          <path d="M27.5 16.5L30 15l2.5 1.5-.6 6.2H28.1z" fill="#C09300" />
          <rect x="28.3" y="22.3" width="3.4" height="1.6" fill="#C09300" />
        </svg>
      );
    case 'de': // Germany
      return (
        <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
          <rect width="60" height="13.34" fill="#000000" />
          <rect y="13.33" width="60" height="13.34" fill="#DD0000" />
          <rect y="26.66" width="60" height="13.34" fill="#FFCE00" />
        </svg>
      );
    case 'fr': // France
      return (
        <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
          <rect width="20" height="40" fill="#002395" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#ED2939" />
        </svg>
      );
    case 'es': // Spain
      return (
        <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
          <rect width="60" height="10" fill="#AA151B" />
          <rect y="10" width="60" height="20" fill="#F1BF00" />
          <rect y="30" width="60" height="10" fill="#AA151B" />
          <rect x="13" y="15" width="7" height="10" rx="2" fill="#AA151B" />
        </svg>
      );
    case 'ja': // Japan
      return (
        <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
          <rect width="60" height="40" fill="#FFFFFF" />
          <circle cx="30" cy="20" r="10.5" fill="#BC002D" />
        </svg>
      );
    case 'ru': // Russia
      return (
        <svg className={className} viewBox="0 0 60 40" aria-hidden="true">
          <rect width="60" height="13.34" fill="#FFFFFF" />
          <rect y="13.33" width="60" height="13.34" fill="#0039A6" />
          <rect y="26.66" width="60" height="13.34" fill="#D52B1E" />
        </svg>
      );
  }
};

export interface LanguageSelectorProps {
  className?: string;
}

const RouterLanguageMenu: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language, setLanguage } = useLanguage();
  const location = useLocation();
  const currentRelative = `${location.pathname}${location.search}${location.hash}`;

  return (
    <div className={styles.langMenu} role="listbox">
      {LANGUAGES.map((lang) => {
        const targetHref = localizePath(currentRelative, lang.code);
        return (
          <Link
            key={lang.code}
            to={targetHref}
            hrefLang={lang.code}
            lang={lang.code}
            className={`${styles.langMenuItem} ${
              language === lang.code ? styles.langMenuItemActive : ''
            }`}
            onClick={() => {
              setLanguage(lang.code);
              onClose();
            }}
            role="option"
            aria-selected={language === lang.code}
          >
            <FlagIcon code={lang.code} className={styles.langFlag} />
            <span>{lang.nativeName}</span>
            <span className={styles.langNameEn}>({lang.name})</span>
          </Link>
        );
      })}
    </div>
  );
};

const StandaloneLanguageMenu: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { language, setLanguage } = useLanguage();
  return (
    <div className={styles.langMenu} role="listbox">
      {LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          type="button"
          className={`${styles.langMenuItem} ${
            language === lang.code ? styles.langMenuItemActive : ''
          }`}
          onClick={() => {
            setLanguage(lang.code);
            onClose();
          }}
          role="option"
          aria-selected={language === lang.code}
        >
          <FlagIcon code={lang.code} className={styles.langFlag} />
          <span>{lang.nativeName}</span>
          <span className={styles.langNameEn}>({lang.name})</span>
        </button>
      ))}
    </div>
  );
};

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ className = '' }) => {
  const { language, t } = useLanguage();
  const inRouter = useInRouterContext();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={dropdownRef} className={`${styles.langSelector} ${className}`}>
      <button
        type="button"
        className={styles.langBtn}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`${currentLang.code.toUpperCase()} — ${t('nav_select_language', 'Select Language')}`}
      >
        <FlagIcon code={currentLang.code} className={styles.langFlag} />
        <span>{currentLang.code.toUpperCase()}</span>
        <svg
          className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {isOpen &&
        (inRouter ? (
          <RouterLanguageMenu onClose={() => setIsOpen(false)} />
        ) : (
          <StandaloneLanguageMenu onClose={() => setIsOpen(false)} />
        ))}
    </div>
  );
};

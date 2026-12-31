import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import type { SearchResultItem } from '@/lib/catalog';
import { searchCatalogApi } from '@/services/catalogService';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './SearchOverlay.module.css';

export interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const POPULAR_TERMS = [
  { query: 'Pyramids', labelKey: 'mega_dest_cairo_label' },
  { query: 'Luxor', labelKey: 'search_city_luxor' },
  { query: 'Nile Cruise', labelKey: 'nav_cruises' },
  { query: 'Dahabiya', labelKey: 'nav_dahabiya' },
  { query: 'Abu Simbel', labelKey: 'mega_dest_abu_simbel_label' },
  { query: 'Red Sea', labelKey: 'search_city_red_sea' },
];

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ isOpen, onClose }) => {
  const { language, t, localizePath } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useFocusTrap(containerRef, isOpen, onClose);

  const translateType = (type: SearchResultItem['type']) => {
    const map: Record<SearchResultItem['type'], string> = {
      Destination: t('search_type_destination', 'Destination'),
      Tour: t('search_type_tour', 'Tour'),
      Package: t('search_type_package', 'Package'),
      Cruise: t('search_type_cruise', 'Cruise'),
      Experience: t('search_type_experience', 'Experience'),
      Article: t('search_type_article', 'Article'),
    };
    return map[type] || type;
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      document.body.style.overflow = '';
      setQuery('');
      setResults([]);
      setIsSearching(false);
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

  useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || !trimmed) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = window.setTimeout(() => {
      searchCatalogApi(trimmed, 'all', language)
        .then(items => {
          if (!cancelled) {
            setResults(items.slice(0, 8));
            setIsSearching(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setResults([]);
            setIsSearching(false);
          }
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, isOpen, language]);

  if (!isOpen) return null;

  const normalizedQuery = query.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalizedQuery) return;
    onClose();
    navigate(localizePath(`/search?q=${encodeURIComponent(normalizedQuery)}`));
  };

  return (
    <div
      className={styles.searchOverlay}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('nav_search', 'Search')}
    >
      <div ref={containerRef} className={styles.searchContainer}>
        <form onSubmit={handleSubmit} className={styles.searchBox}>
          <span style={{ fontSize: '1.15rem', opacity: 0.75 }} aria-hidden="true">🔍</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('search_overlay_placeholder', 'Search pyramids, Luxor, packages, Nile cruises...')}
            className={styles.searchInput}
            aria-label={t('nav_search', 'Search')}
          />
          {normalizedQuery && (
            <button
              type="submit"
              style={{
                background: 'var(--color-egyptian-gold)',
                color: 'var(--color-midnight-black)',
                border: 'none',
                borderRadius: '9999px',
                padding: '0.45rem 1.1rem',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {t('nav_search', 'Search')}
            </button>
          )}
          <button
            type="button"
            className={styles.searchCloseBtn}
            onClick={onClose}
            aria-label={t('modal_close', 'Close dialog')}
          >
            ✕
          </button>
        </form>

        {!normalizedQuery ? (
          <div className={styles.searchResultsBox} style={{ padding: '1.5rem' }}>
            <div
              style={{
                fontSize: '0.72rem',
                textTransform: 'uppercase',
                letterSpacing: '0.14em',
                color: 'var(--color-egyptian-gold)',
                fontWeight: 700,
                marginBottom: '0.85rem',
              }}
            >
              {t('search_popular_heading', 'Popular Searches')}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              {POPULAR_TERMS.map(item => (
                <button
                  key={item.query}
                  type="button"
                  onClick={() => setQuery(item.query)}
                  style={{
                    padding: '0.45rem 0.95rem',
                    borderRadius: '9999px',
                    border: '1px solid rgba(201, 154, 67, 0.35)',
                    background: 'rgba(201, 154, 67, 0.1)',
                    color: 'var(--color-desert-ivory)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {t(item.labelKey, item.query)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.searchResultsBox}>
            {isSearching ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-gray-400)' }}>
                {t('search_searching', 'Searching Egypt journeys...')}
              </div>
            ) : results.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-gray-400)' }}>
                {t('search_no_results_overlay', 'No sanctuary or expedition found for')} &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <div>
                {results.map(item => (
                  <Link
                    key={`${item.type}-${item.id}`}
                    to={localizePath(item.url)}
                    className={styles.searchResultItem}
                    onClick={onClose}
                    style={{ gap: '0.85rem' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                      {item.image && (
                        <img
                          {...buildResponsiveImageProps(item.image, 'thumbnail')}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          style={{
                            width: '3rem',
                            height: '2.25rem',
                            borderRadius: '0.4rem',
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.title}
                        </div>
                        {item.category && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-gray-400)' }}>
                            {item.category}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className={styles.searchResultCategory}>{translateType(item.type)}</span>
                  </Link>
                ))}
                <Link
                  to={localizePath(`/search?q=${encodeURIComponent(normalizedQuery)}`)}
                  onClick={onClose}
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    padding: '0.9rem 1rem',
                    borderTop: '1px solid rgba(255,255,255,0.08)',
                    color: 'var(--color-egyptian-gold)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                  }}
                >
                  {t('search_view_all_results', 'View all results for')} &ldquo;{normalizedQuery}&rdquo; →
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

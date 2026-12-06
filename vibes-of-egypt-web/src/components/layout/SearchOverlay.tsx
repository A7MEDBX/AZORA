import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { SearchResultItem } from '@/lib/catalog';
import { searchCatalogApi } from '@/services/catalogService';
import styles from './Navigation.module.css';

export interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const POPULAR_TERMS = ['Pyramids', 'Luxor', 'Nile Cruise', 'Dahabiya', 'Abu Simbel', 'Red Sea'];

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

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
      searchCatalogApi(trimmed)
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
  }, [query, isOpen]);

  if (!isOpen) return null;

  const normalizedQuery = query.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalizedQuery) return;
    onClose();
    navigate(`/search?q=${encodeURIComponent(normalizedQuery)}`);
  };

  return (
    <div
      className={styles.searchOverlay}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className={styles.searchContainer}>
        <form onSubmit={handleSubmit} className={styles.searchBox}>
          <span style={{ fontSize: '1.15rem', opacity: 0.75 }} aria-hidden="true">🔍</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search pyramids, Luxor, packages, Nile cruises..."
            className={styles.searchInput}
            aria-label="Search catalog"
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
              Search
            </button>
          )}
          <button
            type="button"
            className={styles.searchCloseBtn}
            onClick={onClose}
            aria-label="Close search"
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
              Popular Searches
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              {POPULAR_TERMS.map(term => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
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
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.searchResultsBox}>
            {isSearching ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-gray-400)' }}>
                Searching Egypt journeys...
              </div>
            ) : results.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-gray-400)' }}>
                No sanctuary or expedition found for &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <div>
                {results.map(item => (
                  <Link
                    key={`${item.type}-${item.id}`}
                    to={item.url}
                    className={styles.searchResultItem}
                    onClick={onClose}
                    style={{ gap: '0.85rem' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.title}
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
                    <span className={styles.searchResultCategory}>{item.type}</span>
                  </Link>
                ))}
                <Link
                  to={`/search?q=${encodeURIComponent(normalizedQuery)}`}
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
                  View all results for &ldquo;{normalizedQuery}&rdquo; →
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

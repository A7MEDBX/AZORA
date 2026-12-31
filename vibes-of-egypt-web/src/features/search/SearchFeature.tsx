import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import type { SearchResultItem } from '@/lib/catalog';
import { searchCatalogApi } from '@/services/catalogService';
import { EmptyState } from '@/components/ui';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './SearchFeature.module.css';

type SearchCategory = 'All' | 'Destination' | 'Tour' | 'Package' | 'Cruise' | 'Experience' | 'Article';

const TYPE_PARAM_TO_CATEGORY: Record<string, SearchCategory> = {
  destination: 'Destination',
  tour: 'Tour',
  package: 'Package',
  cruise: 'Cruise',
  experience: 'Experience',
  journal: 'Article',
};

const POPULAR_SEARCHES = [
  { query: 'Cairo', labelKey: 'search_city_cairo' },
  { query: 'Pyramids', labelKey: 'mega_dest_cairo_label' },
  { query: 'Luxor', labelKey: 'search_city_luxor' },
  { query: 'Aswan', labelKey: 'search_city_aswan' },
  { query: 'Nile Cruise', labelKey: 'nav_cruises' },
  { query: 'Dahabiya', labelKey: 'nav_dahabiya' },
  { query: 'Abu Simbel', labelKey: 'mega_dest_abu_simbel_label' },
  { query: 'Red Sea', labelKey: 'search_city_red_sea' },
];

export const SearchFeature: React.FC = () => {
  const { language, t, localizePath } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const rawCategory = searchParams.get('category') as SearchCategory | null;
  const rawType = searchParams.get('type') || '';
  const initialCategory: SearchCategory =
    rawCategory || TYPE_PARAM_TO_CATEGORY[rawType.toLowerCase()] || 'All';

  const [inputVal, setInputVal] = useState(queryParam);
  const [selectedCategory, setSelectedCategory] = useState<SearchCategory>(initialCategory);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    setInputVal(queryParam);
    setSelectedCategory(initialCategory);
  }, [queryParam, initialCategory]);

  const [allResults, setAllResults] = useState<SearchResultItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!queryParam.trim()) {
      setAllResults([]);
      setSearchError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setSearchError(null);
    searchCatalogApi(queryParam, 'all', language)
      .then((results) => {
        if (!cancelled) {
          setAllResults(results);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAllResults([]);
          setSearchError(
            t(
              'search_error_network',
              'We could not complete your search right now. Please check your connection and try again.'
            )
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [queryParam, language, retryTick, t]);

  const filteredResults = useMemo(() => {
    if (selectedCategory === 'All') return allResults;
    return allResults.filter(item => item.type === selectedCategory);
  }, [allResults, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allResults.length };
    allResults.forEach(item => {
      counts[item.type] = (counts[item.type] || 0) + 1;
    });
    return counts;
  }, [allResults]);

  const translateTab = (cat: SearchCategory): string => {
    const map: Record<SearchCategory, string> = {
      All: t('search_tab_all', 'All Results'),
      Destination: t('search_tab_destinations', 'Destinations'),
      Tour: t('search_tab_tours', 'Tours'),
      Package: t('search_tab_packages', 'Packages'),
      Cruise: t('search_tab_cruises', 'Cruises'),
      Experience: t('search_tab_experiences', 'Experiences'),
      Article: t('search_tab_articles', 'Articles'),
    };
    return map[cat] || cat;
  };

  const translateType = (type: SearchResultItem['type']): string => {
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

  const runSearch = (term: string, cat: SearchCategory = selectedCategory) => {
    const trimmed = term.trim();
    const params: Record<string, string> = {};
    if (trimmed) params.q = trimmed;
    if (cat !== 'All') params.category = cat;
    setSearchParams(params);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(inputVal, selectedCategory);
  };

  const handleTabChange = (cat: SearchCategory) => {
    setSelectedCategory(cat);
    const params: Record<string, string> = {};
    if (queryParam) params.q = queryParam;
    if (cat !== 'All') params.category = cat;
    setSearchParams(params);
  };

  const handleClear = () => {
    setInputVal('');
    setSelectedCategory('All');
    setSearchParams({});
  };

  const tabs: SearchCategory[] = [
    'All',
    'Destination',
    'Tour',
    'Package',
    'Cruise',
    'Experience',
    'Article'
  ];

  return (
    <div className={styles.searchWrap}>
      {/* Enhanced Search Input Bar */}
      <div className={styles.searchBarContainer}>
        <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
          <span className={styles.searchIcon} aria-hidden="true">🔍</span>
          <input
            type="text"
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            placeholder={t(
              'search_feature_placeholder',
              'Search pyramids, Luxor, packages, Nile cruises, dahabiya...'
            )}
            className={styles.searchInput}
            aria-label={t('nav_search', 'Search')}
          />
          {inputVal && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={t('search_clear', 'Clear Search')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-gray-400)',
                fontSize: '1.1rem',
                cursor: 'pointer',
                padding: '0 0.5rem',
              }}
            >
              ✕
            </button>
          )}
          <button type="submit" className={styles.searchBtn}>
            {t('nav_search', 'Search')}
          </button>
        </form>

        {/* Quick Popular Search Pills */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            marginTop: '1rem',
          }}
        >
          <span
            style={{
              fontSize: '0.76rem',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: 'var(--color-gray-500)',
              fontWeight: 700,
              marginRight: '0.25rem',
            }}
          >
            {t('search_popular_label', 'Popular:')}
          </span>
          {POPULAR_SEARCHES.map((item) => {
            const isActive = queryParam.toLowerCase() === item.query.toLowerCase();
            return (
              <button
                key={item.query}
                type="button"
                onClick={() => {
                  setInputVal(item.query);
                  runSearch(item.query, 'All');
                }}
                style={{
                  padding: '0.35rem 0.85rem',
                  borderRadius: '9999px',
                  border: isActive
                    ? '1px solid var(--color-egyptian-gold)'
                    : '1px solid var(--color-gray-300)',
                  background: isActive ? 'var(--color-egyptian-gold)' : 'var(--color-bg-primary)',
                  color: isActive ? 'var(--color-midnight-black)' : 'var(--color-gray-700)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                {t(item.labelKey, item.query)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Tabs */}
      {queryParam && (
        <div className={styles.categoryTabs}>
          {tabs.map(cat => {
            const count = categoryCounts[cat] || 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleTabChange(cat)}
                className={`${styles.tabBtn} ${selectedCategory === cat ? styles.tabBtnActive : ''}`}
              >
                <span>{translateTab(cat)}</span>
                <span className={styles.tabCount}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Results Header */}
      {queryParam && !isLoading && (
        <div className={styles.resultsMeta}>
          <span className={styles.resultsCount}>
            {t('search_found', 'Found')} <strong>{filteredResults.length}</strong>{' '}
            {t('search_matching', 'matching')}{' '}
            {selectedCategory === 'All' ? t('search_items', 'items') : translateTab(selectedCategory)}{' '}
            {t('search_for', 'for')} &ldquo;<strong>{queryParam}</strong>&rdquo;
          </span>
          <button type="button" onClick={handleClear} className={styles.clearBtn}>
            {t('search_clear', 'Clear Search')}
          </button>
        </div>
      )}

      {/* Results Grid / Loading / Error / EmptyState */}
      {isLoading ? (
        <div role="status" aria-live="polite" style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--color-gray-600)' }}>
          {t(
            'search_searching_all',
            'Searching across tours, packages, Nile cruises, destinations, and guides...'
          )}
        </div>
      ) : searchError ? (
        <div
          role="alert"
          style={{
            textAlign: 'center',
            padding: '2.5rem 1.5rem',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '1rem',
            color: '#991b1b',
          }}
        >
          <p style={{ marginBottom: '1rem', fontWeight: 600 }}>{searchError}</p>
          <button
            type="button"
            onClick={() => setRetryTick((n) => n + 1)}
            className={styles.searchBtn}
          >
            {t('reviews_page_retry', 'Try Again')}
          </button>
        </div>
      ) : filteredResults.length > 0 ? (
        <div className={styles.resultsGrid}>
          {filteredResults.map(item => (
            <Link key={`${item.type}-${item.id}`} to={localizePath(item.url)} className={styles.resultCard}>
              <img
                {...buildResponsiveImageProps(item.image, 'thumbnail')}
                alt={item.title}
                className={styles.resultImg}
                loading="lazy"
                decoding="async"
              />
              <div className={styles.resultBody}>
                <div className={styles.resultHeader}>
                  <span className={styles.typeBadge}>{translateType(item.type)}</span>
                  <span className={styles.categoryText}>{item.category}</span>
                </div>
                <h3 className={styles.resultTitle}>{item.title}</h3>
                <p className={styles.resultSnippet}>{item.snippet}</p>
                <span className={styles.resultLink}>
                  {t('search_explore_details', 'Explore Details →')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : queryParam ? (
        <EmptyState
          icon="🏺"
          title={t('search_empty_title', 'No Artifacts or Journeys Found')}
          description={t(
            'search_empty_desc',
            'We could not locate any matching catalog items for your query. Try checking spelling or clicking one of the popular searches above.'
          )}
          actionText={t('search_empty_cta', 'Browse All Destinations')}
          actionTo="/destinations"
        />
      ) : (
        <EmptyState
          icon="✨"
          title={t('search_start_title', 'Begin Your Egyptian Exploration')}
          description={t(
            'search_start_desc',
            'Enter keywords above or pick a popular topic to search across our accredited private tours, five-star Nile cruises, curated multi-day packages, and travel tips.'
          )}
          actionText={t('search_start_cta', 'Explore Signature Packages')}
          actionTo="/packages"
        />
      )}
    </div>
  );
};

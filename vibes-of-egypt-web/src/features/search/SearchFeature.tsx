import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import type { SearchResultItem } from '@/lib/catalog';
import { searchCatalogApi } from '@/services/catalogService';
import { EmptyState } from '@/components/ui';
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
  'Cairo',
  'Pyramids',
  'Luxor',
  'Aswan',
  'Nile Cruise',
  'Dahabiya',
  'Abu Simbel',
  'Red Sea',
];

export const SearchFeature: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const rawCategory = searchParams.get('category') as SearchCategory | null;
  const rawType = searchParams.get('type') || '';
  const initialCategory: SearchCategory =
    rawCategory || TYPE_PARAM_TO_CATEGORY[rawType.toLowerCase()] || 'All';

  const [inputVal, setInputVal] = useState(queryParam);
  const [selectedCategory, setSelectedCategory] = useState<SearchCategory>(initialCategory);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setInputVal(queryParam);
    setSelectedCategory(initialCategory);
  }, [queryParam, initialCategory]);

  const [allResults, setAllResults] = useState<SearchResultItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!queryParam.trim()) {
      setAllResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    searchCatalogApi(queryParam)
      .then((results) => {
        if (!cancelled) {
          setAllResults(results);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAllResults([]);
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [queryParam]);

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
            placeholder="Search pyramids, Luxor, packages, Nile cruises, dahabiya..."
            className={styles.searchInput}
            aria-label="Search catalog"
          />
          {inputVal && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search query"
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
            Search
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
            Popular:
          </span>
          {POPULAR_SEARCHES.map((term) => {
            const isActive = queryParam.toLowerCase() === term.toLowerCase();
            return (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setInputVal(term);
                  runSearch(term, 'All');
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
                {term}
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
                <span>{cat === 'All' ? 'All Results' : `${cat}s`}</span>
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
            Found <strong>{filteredResults.length}</strong> matching{' '}
            {selectedCategory === 'All' ? 'items' : `${selectedCategory.toLowerCase()}s`} for &ldquo;
            <strong>{queryParam}</strong>&rdquo;
          </span>
          <button type="button" onClick={handleClear} className={styles.clearBtn}>
            Clear Search
          </button>
        </div>
      )}

      {/* Results Grid / Loading / EmptyState */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--color-gray-600)' }}>
          Searching across tours, packages, Nile cruises, destinations, and guides...
        </div>
      ) : filteredResults.length > 0 ? (
        <div className={styles.resultsGrid}>
          {filteredResults.map(item => (
            <Link key={`${item.type}-${item.id}`} to={item.url} className={styles.resultCard}>
              <img src={item.image} alt={item.title} className={styles.resultImg} loading="lazy" />
              <div className={styles.resultBody}>
                <div className={styles.resultHeader}>
                  <span className={styles.typeBadge}>{item.type}</span>
                  <span className={styles.categoryText}>{item.category}</span>
                </div>
                <h3 className={styles.resultTitle}>{item.title}</h3>
                <p className={styles.resultSnippet}>{item.snippet}</p>
                <span className={styles.resultLink}>Explore Details →</span>
              </div>
            </Link>
          ))}
        </div>
      ) : queryParam ? (
        <EmptyState
          icon="🏺"
          title="No Artifacts or Journeys Found"
          description={`We couldn't locate any matching ${
            selectedCategory === 'All' ? 'catalog items' : selectedCategory.toLowerCase() + 's'
          } for "${queryParam}". Try checking spelling or clicking one of the popular searches above.`}
          actionText="Browse All Destinations"
          actionTo="/destinations"
        />
      ) : (
        <EmptyState
          icon="✨"
          title="Begin Your Egyptian Exploration"
          description="Enter keywords above or pick a popular topic to search across our accredited private tours, five-star Nile cruises, curated multi-day packages, and travel tips."
          actionText="Explore Signature Packages"
          actionTo="/packages"
        />
      )}
    </div>
  );
};

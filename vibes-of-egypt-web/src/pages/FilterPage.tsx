import React, { useMemo, useState, useEffect, useDeferredValue } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { USE_MOCK_DATA } from '@/api/client';
import {
  tours as mockTours,
  packages as mockPackages,
  cruises as mockCruises,
  experiences as mockExperiences,
} from '@/lib/catalog';
import {
  fetchTours,
  fetchPackages,
  fetchCruises,
  fetchExperiences,
} from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, EmptyState, HorizontalCardSkeleton } from '@/components/ui';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Filter.module.css';

type JourneyKind = 'Tour' | 'Package' | 'Cruise' | 'Experience';
type DurationBucket = 'all' | 'half-day' | 'full-day' | 'extended';
type SortOption = 'recommended' | 'price-asc' | 'price-desc' | 'rating-desc';

interface UnifiedJourneyItem {
  id: string;
  kind: JourneyKind;
  title: string;
  url: string;
  image: string;
  badge?: string;
  discount?: string;
  originalPrice?: number;
  price: number;
  priceUnit: string;
  duration: string;
  category: string;
  destination: string;
  destinations: string[];
  destinationSlug?: string;
  rating?: number;
  summary: string;
  tags: string[];
  featured: boolean;
}

const KIND_OPTIONS: JourneyKind[] = ['Tour', 'Package', 'Cruise', 'Experience'];

const DURATION_OPTIONS: { value: DurationBucket; label: string }[] = [
  { value: 'all', label: 'All Durations' },
  { value: 'half-day', label: 'Half Day (3–5 Hours)' },
  { value: 'full-day', label: 'Full Day (6–9 Hours)' },
  { value: 'extended', label: 'Multi-Day / Extended' },
];

function classifyDuration(durationStr = '', kind: JourneyKind): DurationBucket {
  if (kind === 'Package' || kind === 'Cruise') return 'extended';
  const lower = durationStr.toLowerCase();
  if (lower.includes('half') || /\b[1-5]\s*(h|hr|hour)/.test(lower)) {
    return 'half-day';
  }
  if (
    lower.includes('multi') ||
    lower.includes('overnight') ||
    lower.includes('night') ||
    /\b([2-9]|[1-9]\d+)\s*day/.test(lower) ||
    /\b1[0-9]\s*(h|hr|hour)/.test(lower)
  ) {
    return 'extended';
  }
  return 'full-day';
}

export default function FilterPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialDest = searchParams.get('destination') || '';

  const { data: tours, isLoading: loadingTours } = useAsyncData(
    () => fetchTours(),
    [],
    USE_MOCK_DATA ? mockTours : []
  );
  const { data: packages, isLoading: loadingPackages } = useAsyncData(
    () => fetchPackages(),
    [],
    USE_MOCK_DATA ? mockPackages : []
  );
  const { data: cruises, isLoading: loadingCruises } = useAsyncData(
    () => fetchCruises(),
    [],
    USE_MOCK_DATA ? mockCruises : []
  );
  const { data: experiences, isLoading: loadingExperiences } = useAsyncData(
    () => fetchExperiences(),
    [],
    USE_MOCK_DATA ? mockExperiences : []
  );

  const isLoading = loadingTours || loadingPackages || loadingCruises || loadingExperiences;

  usePageMeta({
    title: 'Filter Journeys — Tours, Packages, Nile Cruises & Experiences',
    description:
      'Filter and compare curated Egypt day tours, multi-day luxury packages, Nile cruises, and bespoke experiences by destination, duration, type, and budget.',
  });

  // Unify all bookable catalog items
  const allItems = useMemo<UnifiedJourneyItem[]>(() => {
    const list: UnifiedJourneyItem[] = [];

    for (const t of tours || []) {
      const destName = (t.destinationName || t.city || 'Egypt').trim();
      list.push({
        id: `tour-${t.id}`,
        kind: 'Tour',
        title: t.title,
        url: `/tours/${t.slug || t.id}`,
        image: t.image,
        badge: t.badge || 'Day Tour',
        discount: t.discount,
        originalPrice: t.originalPrice,
        price: Number(t.price) || 0,
        priceUnit: '/ person',
        duration: t.duration || 'Full Day',
        category: (t.category || 'Private Guided').trim(),
        destination: destName,
        destinations: [destName],
        destinationSlug: t.destinationSlug,
        rating: t.rating,
        summary: t.overview || t.description || t.subheadline || '',
        tags: (
          Array.isArray(t.inclusions) && t.inclusions.length > 0
            ? t.inclusions
            : Array.isArray(t.highlights)
            ? t.highlights
            : []
        ).slice(0, 3),
        featured: Boolean(t.featured),
      });
    }

    for (const p of packages || []) {
      const linkedDests = Array.from(
        new Set(
          [
            ...(p.destinationDetails || []).map((d) => d.name),
            ...(p.destinationsCovered || []),
            ...(p.destinations || []),
          ]
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      const primaryDest =
        linkedDests[0] || p.route?.split(/[•,–-]/)[0]?.trim() || 'Egypt';
      list.push({
        id: `pkg-${p.id}`,
        kind: 'Package',
        title: p.title,
        url: `/packages/${p.slug || p.id}`,
        image: p.image,
        badge: p.badge || 'Package',
        discount: p.discount,
        originalPrice: p.originalPrice,
        price: Number(p.price) || 0,
        priceUnit: '/ person',
        duration: p.duration || `${p.durationDays || 7} Days`,
        category: (p.category || 'Classic').trim(),
        destination: linkedDests.length > 1 ? linkedDests.slice(0, 2).join(' • ') : primaryDest,
        destinations: linkedDests.length > 0 ? linkedDests : [primaryDest],
        rating: p.rating,
        summary: p.overview || p.description || '',
        tags: (
          Array.isArray(p.inclusions) && p.inclusions.length > 0
            ? p.inclusions
            : Array.isArray(p.highlights)
            ? p.highlights
            : []
        ).slice(0, 3),
        featured: Boolean(p.featured),
      });
    }

    for (const c of cruises || []) {
      const routeStr = (c.route || 'Luxor to Aswan').trim();
      const routeCities = Array.from(
        new Set(
          routeStr
            .split(/\s+(?:to|&|and)\s+|[•,–—/-]+/i)
            .map((s) => s.trim())
            .filter((s) => s.length > 1)
        )
      );
      list.push({
        id: `cruise-${c.id}`,
        kind: 'Cruise',
        title: c.title,
        url: `/nile-cruises/${c.slug || c.id}`,
        image: c.image,
        badge: c.badge || c.vesselType || 'Nile Cruise',
        discount: c.discount,
        originalPrice: c.originalPrice,
        price: Number(c.price) || 0,
        priceUnit: '/ cabin',
        duration: c.duration || `${c.durationNights || 4} Nights`,
        category: (c.cruiseType || c.vesselType || 'Nile Cruise').trim(),
        destination: routeStr,
        destinations: routeCities.length > 0 ? routeCities : [routeStr],
        rating: c.rating,
        summary: c.lead || c.description || '',
        tags: (
          Array.isArray(c.amenities) && c.amenities.length > 0
            ? c.amenities
            : Array.isArray(c.highlights)
            ? c.highlights
            : []
        ).slice(0, 3),
        featured: Boolean(c.featured),
      });
    }

    for (const e of experiences || []) {
      const expDest = (e.destination?.name || e.location || 'Egypt').trim();
      list.push({
        id: `exp-${e.id}`,
        kind: 'Experience',
        title: e.title,
        url: `/experiences/${e.slug || e.id}`,
        image: e.image,
        badge: e.badge || 'Experience',
        discount: e.discount,
        originalPrice: e.originalPrice,
        price: Number(e.price) || 0,
        priceUnit: '/ person',
        duration: e.duration || 'Half Day',
        category: (e.category || 'Bespoke Experience').trim(),
        destination: expDest,
        destinations: [expDest],
        destinationSlug: e.destination?.slug,
        rating: e.rating,
        summary: e.description || '',
        tags: (Array.isArray(e.highlights) ? e.highlights : []).slice(0, 3),
        featured: Boolean(e.featured),
      });
    }

    return list;
  }, [tours, packages, cruises, experiences]);

  const catalogPriceBounds = useMemo(() => {
    if (allItems.length === 0) return { min: 0, max: 3000 };
    const prices = allItems.map((i) => i.price);
    const min = Math.floor(Math.min(...prices) / 10) * 10;
    const max = Math.ceil(Math.max(...prices) / 50) * 50 || 3000;
    return { min: Math.max(0, min), max: Math.max(max, 100) };
  }, [allItems]);

  const [selectedKinds, setSelectedKinds] = useState<JourneyKind[]>([]);
  const [selectedDestinations, setSelectedDestinations] = useState<string[]>(
    initialDest ? [initialDest] : []
  );
  const [durationFilter, setDurationFilter] = useState<DurationBucket>('all');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(catalogPriceBounds.max);
  const [priceTouched, setPriceTouched] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [pageSize, setPageSize] = useState(8);
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    if (!priceTouched) {
      setMaxPrice(catalogPriceBounds.max);
    }
  }, [catalogPriceBounds.max, priceTouched]);

  useEffect(() => {
    document.body.style.overflow = mobileDrawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileDrawerOpen]);

  const kindCounts = useMemo(() => {
    const map: Record<JourneyKind, number> = { Tour: 0, Package: 0, Cruise: 0, Experience: 0 };
    for (const item of allItems) map[item.kind] += 1;
    return map;
  }, [allItems]);

  const destinationFacets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allItems) {
      for (const dest of item.destinations) {
        counts.set(dest, (counts.get(dest) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [allItems]);

  const categoryFacets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allItems) {
      counts.set(item.category, (counts.get(item.category) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [allItems]);

  const discountedCount = useMemo(
    () => allItems.filter((i) => Boolean(i.discount)).length,
    [allItems]
  );

  const filteredItems = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();

    const matched = allItems.filter((item) => {
      if (selectedKinds.length > 0 && !selectedKinds.includes(item.kind)) {
        return false;
      }

      if (selectedDestinations.length > 0) {
        const match = selectedDestinations.some((sel) => {
          const target = sel.toLowerCase();
          return (
            item.destinations.some((d) => d.toLowerCase().includes(target)) ||
            item.destination.toLowerCase().includes(target) ||
            Boolean(item.destinationSlug && target === item.destinationSlug.toLowerCase())
          );
        });
        if (!match) return false;
      }

      if (durationFilter !== 'all') {
        if (classifyDuration(item.duration, item.kind) !== durationFilter) return false;
      }

      if (selectedCategories.length > 0) {
        if (!selectedCategories.some((c) => c.toLowerCase() === item.category.toLowerCase())) {
          return false;
        }
      }

      if (priceTouched && item.price > maxPrice) {
        return false;
      }

      if (offersOnly && !item.discount) {
        return false;
      }

      if (q) {
        const haystack = [
          item.title,
          item.summary,
          item.category,
          item.destination,
          item.kind,
          ...item.tags,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...matched];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating-desc') {
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [
    allItems,
    selectedKinds,
    selectedDestinations,
    durationFilter,
    selectedCategories,
    priceTouched,
    maxPrice,
    offersOnly,
    deferredSearchQuery,
    sortBy,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedKinds,
    selectedDestinations,
    durationFilter,
    selectedCategories,
    maxPrice,
    priceTouched,
    offersOnly,
    deferredSearchQuery,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = filteredItems.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleKind = (kind: JourneyKind) => {
    setSelectedKinds((prev) =>
      prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind]
    );
  };

  const toggleDestination = (name: string) => {
    setSelectedDestinations((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const toggleCategory = (name: string) => {
    setSelectedCategories((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const resetAllFilters = () => {
    setSelectedKinds([]);
    setSelectedDestinations([]);
    setDurationFilter('all');
    setSelectedCategories([]);
    setMaxPrice(catalogPriceBounds.max);
    setPriceTouched(false);
    setOffersOnly(false);
    setSearchQuery('');
    setPageSize(8);
    setCurrentPage(1);
  };

  const activeFilterCount =
    selectedKinds.length +
    selectedDestinations.length +
    selectedCategories.length +
    (durationFilter !== 'all' ? 1 : 0) +
    (priceTouched && maxPrice < catalogPriceBounds.max ? 1 : 0) +
    (offersOnly ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const renderFilterControls = () => (
    <>
      {/* Journey Type */}
      <div className={styles.filterGroup}>
        <div className={styles.filterGroupTitle}>
          <span>Journey Type</span>
          {selectedKinds.length > 0 && (
            <span className={styles.filterGroupCount}>({selectedKinds.length})</span>
          )}
        </div>
        <div className={styles.optionList}>
          {KIND_OPTIONS.map((kind) => (
            <label key={kind} className={styles.optionItem}>
              <span className={styles.optionLeft}>
                <input
                  type="checkbox"
                  checked={selectedKinds.includes(kind)}
                  onChange={() => toggleKind(kind)}
                />
                <span>{kind === 'Tour' ? 'Day Tours' : `${kind}s`}</span>
              </span>
              <span className={styles.optionCount}>{kindCounts[kind]}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Destination */}
      {destinationFacets.length > 0 && (
        <div className={styles.filterGroup}>
          <div className={styles.filterGroupTitle}>
            <span>Destination</span>
            {selectedDestinations.length > 0 && (
              <span className={styles.filterGroupCount}>({selectedDestinations.length})</span>
            )}
          </div>
          <div className={styles.optionList}>
            {destinationFacets.map((dest) => (
              <label key={dest.name} className={styles.optionItem}>
                <span className={styles.optionLeft}>
                  <input
                    type="checkbox"
                    checked={selectedDestinations.includes(dest.name)}
                    onChange={() => toggleDestination(dest.name)}
                  />
                  <span>{dest.name}</span>
                </span>
                <span className={styles.optionCount}>{dest.count}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Duration */}
      <div className={styles.filterGroup}>
        <div className={styles.filterGroupTitle}>
          <span>Duration</span>
        </div>
        <div className={styles.optionList}>
          {DURATION_OPTIONS.map((opt) => (
            <label key={opt.value} className={styles.optionItem}>
              <span className={styles.optionLeft}>
                <input
                  type="radio"
                  name="journey-duration-filter"
                  checked={durationFilter === opt.value}
                  onChange={() => setDurationFilter(opt.value)}
                />
                <span>{opt.label}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Category / Experience Style */}
      {categoryFacets.length > 0 && (
        <div className={styles.filterGroup}>
          <div className={styles.filterGroupTitle}>
            <span>Experience Style</span>
            {selectedCategories.length > 0 && (
              <span className={styles.filterGroupCount}>({selectedCategories.length})</span>
            )}
          </div>
          <div className={styles.optionList}>
            {categoryFacets.map((cat) => (
              <label key={cat.name} className={styles.optionItem}>
                <span className={styles.optionLeft}>
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat.name)}
                    onChange={() => toggleCategory(cat.name)}
                  />
                  <span>{cat.name}</span>
                </span>
                <span className={styles.optionCount}>{cat.count}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Price Range Slider */}
      <div className={styles.filterGroup}>
        <div className={styles.priceHeader}>
          <span className={styles.filterGroupTitle} style={{ marginBottom: 0 }}>
            Price Range ($ USD)
          </span>
          <span className={styles.priceValueBadge}>Up to ${maxPrice}</span>
        </div>
        <input
          type="range"
          min={catalogPriceBounds.min}
          max={catalogPriceBounds.max}
          step={10}
          value={maxPrice}
          onChange={(e) => {
            setPriceTouched(true);
            setMaxPrice(Number(e.target.value));
          }}
          className={styles.rangeSlider}
          aria-label="Maximum price in USD"
        />
        <div className={styles.rangeBounds}>
          <span>${catalogPriceBounds.min}</span>
          <span>${catalogPriceBounds.max}+</span>
        </div>
      </div>

      {/* Special Offers Toggle */}
      {discountedCount > 0 && (
        <div className={styles.filterGroup}>
          <label className={styles.optionItem}>
            <span className={styles.optionLeft}>
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={(e) => setOffersOnly(e.target.checked)}
              />
              <span>Special Offers Only</span>
            </span>
            <span className={styles.optionCount}>{discountedCount}</span>
          </label>
        </div>
      )}

      {/* Bespoke CTA */}
      <div className={styles.conciergeBox}>
        <p className={styles.conciergeText}>Need a bespoke multi-stop itinerary crafted to your pace?</p>
        <Link to="/plan-your-trip" className={styles.conciergeLink}>
          <span>Request Custom Journey</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </>
  );

  return (
    <div className={styles.pageWrap}>
      {/* Editorial Header */}
      <header className={styles.heroHeader}>
        <Container size="standard">
          <nav className={styles.breadcrumbsRow} aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span className={styles.breadcrumbCurrent}>Filter</span>
          </nav>
          <span className={styles.headerOverline}>Catalog &amp; Smart Filter</span>
          <h1 className={styles.headerTitle}>Filter &amp; Explore Egypt Journeys</h1>
          <p className={styles.headerSubtitle}>
            Refine private day tours, multi-day signature packages, luxury Nile cruises, and
            curated experiences by destination, duration, style, and budget.
          </p>
        </Container>
      </header>

      {/* Main Catalog Body */}
      <section className={styles.catalogWrap}>
        <Container size="standard">
          {/* Active Filters & Inline Search */}
          <div className={styles.activeFiltersStrip}>
            <div className={styles.activeChipsGroup}>
              <button
                type="button"
                className={styles.mobileFilterBtn}
                onClick={() => setMobileDrawerOpen(true)}
              >
                <SlidersHorizontal size={15} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className={styles.mobileFilterCount}>{activeFilterCount}</span>
                )}
              </button>

              {activeFilterCount > 0 && <span className={styles.activeLabel}>Active Filters:</span>}

              {selectedKinds.map((kind) => (
                <span key={`kind-${kind}`} className={styles.filterChip}>
                  <span>
                    Journey: <strong>{kind}</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => toggleKind(kind)}
                    aria-label={`Remove ${kind}`}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}

              {selectedDestinations.map((dest) => (
                <span key={`dest-${dest}`} className={styles.filterChip}>
                  <span>
                    Destination: <strong>{dest}</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => toggleDestination(dest)}
                    aria-label={`Remove destination ${dest}`}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}

              {durationFilter !== 'all' && (
                <span className={styles.filterChip}>
                  <span>
                    Duration:{' '}
                    <strong>
                      {DURATION_OPTIONS.find((d) => d.value === durationFilter)?.label}
                    </strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => setDurationFilter('all')}
                    aria-label="Remove duration filter"
                  >
                    <X size={13} />
                  </button>
                </span>
              )}

              {selectedCategories.map((cat) => (
                <span key={`cat-${cat}`} className={styles.filterChip}>
                  <span>
                    Style: <strong>{cat}</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => toggleCategory(cat)}
                    aria-label={`Remove style ${cat}`}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}

              {priceTouched && maxPrice < catalogPriceBounds.max && (
                <span className={styles.filterChip}>
                  <span>
                    Max Price: <strong>${maxPrice}</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => {
                      setPriceTouched(false);
                      setMaxPrice(catalogPriceBounds.max);
                    }}
                    aria-label="Remove max price filter"
                  >
                    <X size={13} />
                  </button>
                </span>
              )}

              {offersOnly && (
                <span className={styles.filterChip}>
                  <span>
                    <strong>Special Offers</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => setOffersOnly(false)}
                    aria-label="Remove special offers filter"
                  >
                    <X size={13} />
                  </button>
                </span>
              )}

              {activeFilterCount > 0 && (
                <button type="button" onClick={resetAllFilters} className={styles.clearAllBtn}>
                  Clear All
                </button>
              )}
            </div>

            <div className={styles.inlineSearchWrap}>
              <Search size={15} className={styles.inlineSearchIcon} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by monument or topic..."
                className={styles.inlineSearchInput}
                aria-label="Search journeys by monument or topic"
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.inlineSearchClear}
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search text"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* 2-Column Sidebar + Results */}
          <div className={styles.catalogLayout}>
            <aside className={styles.sidebar} aria-label="Journey filters">
              <div className={styles.sidebarHeader}>
                <span className={styles.sidebarTitle}>
                  <SlidersHorizontal size={17} />
                  Filters
                </span>
                <button type="button" onClick={resetAllFilters} className={styles.resetBtn}>
                  Reset
                </button>
              </div>
              {renderFilterControls()}
            </aside>

            <div className={styles.resultsCol}>
              <div className={styles.resultsTopBar}>
                <div>
                  <span className={styles.inventoryOverline}>Verified Catalog Inventory</span>
                  <div className={styles.inventoryHeading}>
                    Showing{' '}
                    <span className={styles.inventoryCountHighlight}>
                      {filteredItems.length} Available Journey
                      {filteredItems.length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                <div className={styles.sortGroup}>
                  <label htmlFor="filter-sort-select" className={styles.sortLabel}>
                    Sort by:
                  </label>
                  <select
                    id="filter-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className={styles.sortSelect}
                  >
                    <option value="recommended">Recommended &amp; Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="rating-desc">Highest Rated</option>
                  </select>
                </div>
              </div>

              {isLoading && allItems.length === 0 ? (
                <HorizontalCardSkeleton count={4} />
              ) : paginatedItems.length > 0 ? (
                <div className={styles.cardsList}>
                  {paginatedItems.map((item) => (
                    <article key={item.id} className={styles.tourRowCard}>
                      <Link to={item.url} className={styles.cardMedia}>
                        <img
                          src={item.image}
                          alt={item.title}
                          className={styles.cardImg}
                          loading="lazy"
                        />
                        {item.badge && <span className={styles.cardBadge}>{item.badge}</span>}
                        {item.discount && (
                          <span className={styles.cardDiscountBadge}>{item.discount}</span>
                        )}
                        <span className={styles.cardLocationPill}>
                          <MapPin size={12} />
                          {item.destination}
                        </span>
                      </Link>

                      <div className={styles.cardContent}>
                        <div className={styles.cardMetaRow}>
                          <span className={styles.metaItem}>
                            <Clock size={13} />
                            {item.duration}
                          </span>
                          <span>•</span>
                          <span className={styles.metaItem}>
                            <Sparkles size={13} />
                            {item.kind} — {item.category}
                          </span>
                          {item.rating ? (
                            <>
                              <span>•</span>
                              <span className={styles.metaItem}>
                                <Star size={13} fill="currentColor" color="#c99a43" />
                                {item.rating}
                              </span>
                            </>
                          ) : null}
                        </div>

                        <Link to={item.url} className={styles.cardTitleLink}>
                          {item.title}
                        </Link>

                        <p className={styles.cardDesc}>{item.summary}</p>

                        {item.tags.length > 0 && (
                          <div className={styles.featureTags}>
                            {item.tags.map((tag, idx) => (
                              <span key={idx} className={styles.featureTag}>
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className={styles.cardBottom}>
                          <div>
                            <span className={styles.priceLabel}>Starting From</span>
                            <div className={styles.priceLine}>
                              {item.originalPrice && item.originalPrice > item.price && (
                                <span className={styles.originalPrice}>${item.originalPrice}</span>
                              )}
                              <span className={styles.currentPrice}>${item.price}</span>
                              <span className={styles.priceUnit}>{item.priceUnit}</span>
                            </div>
                          </div>

                          <Link to={item.url} className={styles.viewDetailsBtn}>
                            <span>View Details</span>
                            <ArrowRight size={15} />
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon="🗺️"
                  title="No Matching Journeys Found"
                  description="Try adjusting your journey type, destination, duration, price slider, or search keyword."
                  actionText="Reset All Filters"
                  onAction={resetAllFilters}
                />
              )}

              {filteredItems.length > 0 && (
                <div className={styles.paginationBar}>
                  <span className={styles.paginationInfo}>
                    Showing page {safePage} of {totalPages} ({filteredItems.length} total journey
                    {filteredItems.length === 1 ? '' : 's'})
                  </span>

                  <div className={styles.paginationPages}>
                    <button
                      type="button"
                      className={styles.pageCircleBtn}
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={15} />
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`${styles.pageCircleBtn} ${
                          pageNum === safePage ? styles.pageCircleActive : ''
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      className={styles.pageCircleBtn}
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Next page"
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>

                  {paginatedItems.length < filteredItems.length && (
                    <button
                      type="button"
                      className={styles.loadMoreBtn}
                      onClick={() => setPageSize((prev) => prev + 8)}
                    >
                      <span>Load More</span>
                      <ChevronDown size={15} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* Mobile & Tablet Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          className={styles.drawerBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Journey filters drawer"
        >
          <div className={styles.drawerPanel}>
            <div className={styles.drawerTopBar}>
              <span className={styles.sidebarTitle}>
                <SlidersHorizontal size={17} />
                Filters
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button type="button" onClick={resetAllFilters} className={styles.resetBtn}>
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close filters"
                  style={{ color: '#171714', padding: '0.2rem' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {renderFilterControls()}

            <button
              type="button"
              className={styles.drawerApplyBtn}
              onClick={() => setMobileDrawerOpen(false)}
            >
              Show {filteredItems.length} Journey{filteredItems.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

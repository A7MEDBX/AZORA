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
import {
  fetchTours,
  fetchPackages,
  fetchCruises,
  fetchExperiences,
} from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedList, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import { Container, EmptyState, HorizontalCardSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildBreadcrumbListSchema } from '@/utils/structuredData';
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
  rawDuration: string;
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
  const { language, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialDest = searchParams.get('destination') || '';

  const { data: tours, isLoading: loadingTours } = useAsyncData(
    () => fetchTours({ lang: language }),
    [language],
    []
  );
  const { data: packages, isLoading: loadingPackages } = useAsyncData(
    () => fetchPackages({ lang: language }),
    [language],
    []
  );
  const { data: cruises, isLoading: loadingCruises } = useAsyncData(
    () => fetchCruises({ lang: language }),
    [language],
    []
  );
  const { data: experiences, isLoading: loadingExperiences } = useAsyncData(
    () => fetchExperiences({ lang: language }),
    [language],
    []
  );

  const isLoading = loadingTours || loadingPackages || loadingCruises || loadingExperiences;

  const hasFilterQuery = searchParams.toString().length > 0;
  usePageMeta({
    title: t('filter_title', 'Filter & Explore Egypt Journeys'),
    description: t(
      'filter_subtitle',
      'Refine private day tours, multi-day signature packages, luxury Nile cruises, and curated experiences by destination, duration, style, and budget.'
    ),
    robots: hasFilterQuery ? 'noindex, follow' : 'index, follow',
    canonicalPath: '/filter',
    includeHreflang: !hasFilterQuery,
  });

  const filterBreadcrumbs = useMemo(
    () =>
      hasFilterQuery
        ? null
        : {
            '@context': 'https://schema.org',
            '@graph': [
              buildBreadcrumbListSchema(
                [
                  { name: t('nav_home', 'Home'), path: '/' },
                  { name: t('filter_title', 'Filter & Explore Egypt Journeys'), path: '/filter' },
                ],
                language
              ),
            ],
          },
    [hasFilterQuery, language, t]
  );
  useJsonLd('page-schema', filterBreadcrumbs);

  const durationOptions: { value: DurationBucket; label: string }[] = [
    { value: 'all', label: t('filter_dur_all', 'All Durations') },
    { value: 'half-day', label: t('filter_dur_half', 'Half Day (3–5 Hours)') },
    { value: 'full-day', label: t('filter_dur_full', 'Full Day (6–9 Hours)') },
    { value: 'extended', label: t('filter_dur_extended', 'Multi-Day / Extended') },
  ];

  const translateKindPlural = (kind: JourneyKind): string => {
    switch (kind) {
      case 'Tour':
        return t('filter_kind_tours', 'Day Tours');
      case 'Package':
        return t('filter_kind_packages', 'Packages');
      case 'Cruise':
        return t('filter_kind_cruises', 'Cruises');
      case 'Experience':
        return t('filter_kind_experiences', 'Experiences');
    }
  };

  const translateKindSingular = (kind: JourneyKind): string => {
    switch (kind) {
      case 'Tour':
        return t('search_type_tour', 'Tour');
      case 'Package':
        return t('search_type_package', 'Package');
      case 'Cruise':
        return t('search_type_cruise', 'Cruise');
      case 'Experience':
        return t('search_type_experience', 'Experience');
    }
  };

  // Unify all bookable catalog items with full localization
  const allItems = useMemo<UnifiedJourneyItem[]>(() => {
    const list: UnifiedJourneyItem[] = [];
    const perPersonUnit = t('per_person_slash', '/ person');
    const perCabinUnit = t('per_cabin', '/ cabin');
    const egyptLabel = t('card_egypt', 'Egypt');

    for (const item of tours || []) {
      const destName = (
        (item.destination ? getLocalizedValue(item.destination, 'name', language) : '') ||
        getLocalizedValue(item, 'city', language) ||
        item.destinationName ||
        egyptLabel
      ).trim();
      const locInclusions = getLocalizedList(item, 'included', language);
      const locHighlights = getLocalizedList(item, 'highlights', language);
      list.push({
        id: `tour-${item.id}`,
        kind: 'Tour',
        title: getLocalizedValue(item, 'title', language),
        url: `/tours/${item.slug || item.id}`,
        image: item.image,
        badge: getLocalizedValue(item, 'badge', language) || t('nav_daily_tours', 'Daily Tours'),
        discount: getLocalizedValue(item, 'discount', language) || undefined,
        originalPrice: item.originalPrice,
        price: Number(item.price) || 0,
        priceUnit: perPersonUnit,
        duration: getLocalizedValue(item, 'duration', language) || t('filter_dur_full', 'Full Day'),
        rawDuration: item.duration || 'Full Day',
        category: (getLocalizedValue(item, 'category', language) || t('private_tour', 'Private Tour')).trim(),
        destination: destName,
        destinations: [destName],
        destinationSlug: item.destinationSlug,
        rating: item.rating,
        summary:
          getLocalizedValue(item, 'overview', language) ||
          getLocalizedValue(item, 'description', language) ||
          getLocalizedValue(item, 'subheadline', language) ||
          '',
        tags: (locInclusions.length > 0 ? locInclusions : locHighlights).slice(0, 3),
        featured: Boolean(item.featured),
      });
    }

    for (const p of packages || []) {
      const linkedDests = Array.from(
        new Set(
          [
            ...(p.destinationDetails || []).map((d) => getLocalizedValue(d, 'name', language)),
            ...(p.destinationDetails && p.destinationDetails.length > 0
              ? []
              : p.destinationsCovered || []),
          ]
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      const locRoute = getLocalizedValue(p, 'route', language);
      const primaryDest =
        linkedDests[0] || locRoute?.split(/[•,–-]/)[0]?.trim() || egyptLabel;
      const locInclusions = getLocalizedList(p, 'inclusions', language);
      const locHighlights = getLocalizedList(p, 'highlights', language);
      list.push({
        id: `pkg-${p.id}`,
        kind: 'Package',
        title: getLocalizedValue(p, 'title', language),
        url: `/packages/${p.slug || p.id}`,
        image: p.image,
        badge: getLocalizedValue(p, 'badge', language) || t('card_package_default', 'Package'),
        discount: getLocalizedValue(p, 'discount', language) || undefined,
        originalPrice: p.originalPrice,
        price: Number(p.price) || 0,
        priceUnit: perPersonUnit,
        duration:
          getLocalizedValue(p, 'duration', language) ||
          `${p.durationDays || 7} ${t('days', 'Days')}`,
        rawDuration: p.duration || `${p.durationDays || 7} Days`,
        category: (getLocalizedValue(p, 'category', language) || t('card_package_default', 'Package')).trim(),
        destination: linkedDests.length > 1 ? linkedDests.slice(0, 2).join(' • ') : primaryDest,
        destinations: linkedDests.length > 0 ? linkedDests : [primaryDest],
        rating: p.rating,
        summary:
          getLocalizedValue(p, 'overview', language) ||
          getLocalizedValue(p, 'description', language) ||
          '',
        tags: (locInclusions.length > 0 ? locInclusions : locHighlights).slice(0, 3),
        featured: Boolean(p.featured),
      });
    }

    for (const c of cruises || []) {
      const routeStr = (getLocalizedValue(c, 'route', language) || 'Luxor – Aswan').trim();
      const routeCities = Array.from(
        new Set(
          routeStr
            .split(/\s+(?:to|&|and|und|et|y|و|и)\s+|[•,–—/-]+/i)
            .map((s) => s.trim())
            .filter((s) => s.length > 1)
        )
      );
      const locAmenities = getLocalizedList(c, 'amenities', language);
      const locHighlights = getLocalizedList(c, 'highlights', language);
      list.push({
        id: `cruise-${c.id}`,
        kind: 'Cruise',
        title: getLocalizedValue(c, 'title', language),
        url: `/nile-cruises/${c.slug || c.id}`,
        image: c.image,
        badge:
          getLocalizedValue(c, 'badge', language) ||
          getLocalizedValue(c, 'vesselType', language) ||
          t('nav_cruises', 'Nile Cruises'),
        discount: getLocalizedValue(c, 'discount', language) || undefined,
        originalPrice: c.originalPrice,
        price: Number(c.price) || 0,
        priceUnit: perCabinUnit,
        duration:
          getLocalizedValue(c, 'duration', language) ||
          `${c.durationNights || 4} ${t('nights', 'Nights')}`,
        rawDuration: c.duration || `${c.durationNights || 4} Nights`,
        category: (
          getLocalizedValue(c, 'cruiseType', language) ||
          getLocalizedValue(c, 'vesselType', language) ||
          t('nav_cruises', 'Nile Cruises')
        ).trim(),
        destination: routeStr,
        destinations: routeCities.length > 0 ? routeCities : [routeStr],
        rating: c.rating,
        summary:
          getLocalizedValue(c, 'lead', language) ||
          getLocalizedValue(c, 'description', language) ||
          '',
        tags: (locAmenities.length > 0 ? locAmenities : locHighlights).slice(0, 3),
        featured: Boolean(c.featured),
      });
    }

    for (const e of experiences || []) {
      const expDest = (
        (e.destination ? getLocalizedValue(e.destination, 'name', language) : '') ||
        getLocalizedValue(e, 'location', language) ||
        egyptLabel
      ).trim();
      const locHighlights = getLocalizedList(e, 'highlights', language);
      list.push({
        id: `exp-${e.id}`,
        kind: 'Experience',
        title: getLocalizedValue(e, 'title', language),
        url: `/experiences/${e.slug || e.id}`,
        image: e.image,
        badge:
          getLocalizedValue(e, 'badge', language) || t('card_experience_default', 'Experience'),
        discount: getLocalizedValue(e, 'discount', language) || undefined,
        originalPrice: e.originalPrice,
        price: Number(e.price) || 0,
        priceUnit: perPersonUnit,
        duration: getLocalizedValue(e, 'duration', language) || t('card_flexible', 'Flexible'),
        rawDuration: e.duration || 'Half Day',
        category: (
          getLocalizedValue(e, 'category', language) || t('card_experience_default', 'Experience')
        ).trim(),
        destination: expDest,
        destinations: [expDest],
        destinationSlug: e.destination?.slug,
        rating: e.rating,
        summary: getLocalizedValue(e, 'description', language) || '',
        tags: locHighlights.slice(0, 3),
        featured: Boolean(e.featured),
      });
    }

    return list;
  }, [tours, packages, cruises, experiences, language, t]);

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
        if (classifyDuration(item.rawDuration, item.kind) !== durationFilter) return false;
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
          <span>{t('filter_journey_type', 'Journey Type')}</span>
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
                <span>{translateKindPlural(kind)}</span>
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
            <span>{t('filter_destination', 'Destination')}</span>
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
          <span>{t('filter_duration', 'Duration')}</span>
        </div>
        <div className={styles.optionList}>
          {durationOptions.map((opt) => (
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
            <span>{t('filter_experience_style', 'Experience Style')}</span>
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
            {t('filter_price_range', 'Price Range ($ USD)')}
          </span>
          <span className={styles.priceValueBadge}>
            {t('filter_up_to', 'Up to')} ${maxPrice}
          </span>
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
          aria-label={t('filter_price_range', 'Price Range ($ USD)')}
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
              <span>{t('filter_special_offers_only', 'Special Offers Only')}</span>
            </span>
            <span className={styles.optionCount}>{discountedCount}</span>
          </label>
        </div>
      )}

      {/* Bespoke CTA */}
      <div className={styles.conciergeBox}>
        <p className={styles.conciergeText}>
          {t('filter_concierge_prompt', 'Need a bespoke multi-stop itinerary crafted to your pace?')}
        </p>
        <Link to="/plan-your-trip" className={styles.conciergeLink}>
          <span>{t('filter_request_custom', 'Request Custom Journey')}</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </>
  );

  return (
    <div className={styles.pageWrap}>
      {/* Editorial Header */}
      <PageHero
        overline={t('filter_overline', 'Catalog & Smart Filter')}
        title={t('filter_title', 'Filter & Explore Egypt Journeys')}
        subtitle={t(
          'filter_subtitle',
          'Refine private day tours, multi-day signature packages, luxury Nile cruises, and curated experiences by destination, duration, style, and budget.'
        )}
        imageUrl={PAGE_COVERS.filter.url}
        imageAlt={PAGE_COVERS.filter.alt}
        objectPosition={PAGE_COVERS.filter.objectPosition}
        align="start"
        breadcrumbs={
          <nav className={styles.breadcrumbsRow} aria-label="Breadcrumb">
            <Link to="/">{t('nav_home', 'Home')}</Link>
            <span>/</span>
            <span className={styles.breadcrumbCurrent}>{t('nav_filter', 'Filter')}</span>
          </nav>
        }
      />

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
                <span>{t('filter_filters', 'Filters')}</span>
                {activeFilterCount > 0 && (
                  <span className={styles.mobileFilterCount}>{activeFilterCount}</span>
                )}
              </button>

              {activeFilterCount > 0 && (
                <span className={styles.activeLabel}>
                  {t('filter_active_filters', 'Active Filters:')}
                </span>
              )}

              {selectedKinds.map((kind) => (
                <span key={`kind-${kind}`} className={styles.filterChip}>
                  <span>
                    {t('filter_chip_journey', 'Journey:')}{' '}
                    <strong>{translateKindSingular(kind)}</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => toggleKind(kind)}
                    aria-label={kind}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}

              {selectedDestinations.map((dest) => (
                <span key={`dest-${dest}`} className={styles.filterChip}>
                  <span>
                    {t('filter_chip_destination', 'Destination:')} <strong>{dest}</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => toggleDestination(dest)}
                    aria-label={dest}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}

              {durationFilter !== 'all' && (
                <span className={styles.filterChip}>
                  <span>
                    {t('filter_chip_duration', 'Duration:')}{' '}
                    <strong>
                      {durationOptions.find((d) => d.value === durationFilter)?.label}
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
                    {t('filter_chip_style', 'Style:')} <strong>{cat}</strong>
                  </span>
                  <button
                    type="button"
                    className={styles.chipRemoveBtn}
                    onClick={() => toggleCategory(cat)}
                    aria-label={cat}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}

              {priceTouched && maxPrice < catalogPriceBounds.max && (
                <span className={styles.filterChip}>
                  <span>
                    {t('filter_chip_max_price', 'Max Price:')} <strong>${maxPrice}</strong>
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
                    <strong>{t('filter_chip_offers', 'Special Offers')}</strong>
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
                  {t('filter_clear_all', 'Clear All')}
                </button>
              )}
            </div>

            <div className={styles.inlineSearchWrap}>
              <Search size={15} className={styles.inlineSearchIcon} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('filter_search_placeholder', 'Search by monument or topic...')}
                className={styles.inlineSearchInput}
                aria-label={t('filter_search_placeholder', 'Search by monument or topic...')}
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.inlineSearchClear}
                  onClick={() => setSearchQuery('')}
                  aria-label={t('search_clear', 'Clear Search')}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* 2-Column Sidebar + Results */}
          <div className={styles.catalogLayout}>
            <aside className={styles.sidebar} aria-label={t('filter_filters', 'Filters')}>
              <div className={styles.sidebarHeader}>
                <span className={styles.sidebarTitle}>
                  <SlidersHorizontal size={17} />
                  {t('filter_filters', 'Filters')}
                </span>
                <button type="button" onClick={resetAllFilters} className={styles.resetBtn}>
                  {t('filter_reset', 'Reset')}
                </button>
              </div>
              {renderFilterControls()}
            </aside>

            <div className={styles.resultsCol}>
              <div className={styles.resultsTopBar}>
                <div>
                  <span className={styles.inventoryOverline}>
                    {t('filter_inventory_overline', 'Verified Catalog Inventory')}
                  </span>
                  <div className={styles.inventoryHeading}>
                    {t('filter_showing', 'Showing')}{' '}
                    <span className={styles.inventoryCountHighlight}>
                      {filteredItems.length}{' '}
                      {filteredItems.length === 1
                        ? t('filter_available_journey_single', 'Available Journey')
                        : t('filter_available_journey_plural', 'Available Journeys')}
                    </span>
                  </div>
                </div>

                <div className={styles.sortGroup}>
                  <label htmlFor="filter-sort-select" className={styles.sortLabel}>
                    {t('filter_sort_by', 'Sort by:')}
                  </label>
                  <select
                    id="filter-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className={styles.sortSelect}
                  >
                    <option value="recommended">
                      {t('filter_sort_recommended', 'Recommended & Featured')}
                    </option>
                    <option value="price-asc">
                      {t('filter_sort_price_asc', 'Price: Low to High')}
                    </option>
                    <option value="price-desc">
                      {t('filter_sort_price_desc', 'Price: High to Low')}
                    </option>
                    <option value="rating-desc">
                      {t('filter_sort_rating_desc', 'Highest Rated')}
                    </option>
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
                          {...buildResponsiveImageProps(item.image, 'card')}
                          alt={item.title}
                          className={styles.cardImg}
                          loading="lazy"
                          decoding="async"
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
                            {translateKindSingular(item.kind)} — {item.category}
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
                            <span className={styles.priceLabel}>
                              {t('starting_from', 'Starting from')}
                            </span>
                            <div className={styles.priceLine}>
                              {item.originalPrice && item.originalPrice > item.price && (
                                <span className={styles.originalPrice}>${item.originalPrice}</span>
                              )}
                              <span className={styles.currentPrice}>${item.price}</span>
                              <span className={styles.priceUnit}>{item.priceUnit}</span>
                            </div>
                          </div>

                          <Link to={item.url} className={styles.viewDetailsBtn}>
                            <span>{t('btn_view_details', 'View Details')}</span>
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
                  title={t('filter_empty_title', 'No Matching Journeys Found')}
                  description={t(
                    'filter_empty_desc',
                    'Try adjusting your journey type, destination, duration, price slider, or search keyword.'
                  )}
                  actionText={t('filter_empty_cta', 'Reset All Filters')}
                  onAction={resetAllFilters}
                />
              )}

              {filteredItems.length > 0 && (
                <div className={styles.paginationBar}>
                  <span className={styles.paginationInfo}>
                    {t('filter_showing_page', 'Showing page')} {safePage}{' '}
                    {t('filter_of', 'of')} {totalPages} ({filteredItems.length}{' '}
                    {filteredItems.length === 1
                      ? t('filter_total_journey_single', 'total journey')
                      : t('filter_total_journey_plural', 'total journeys')}
                    )
                  </span>

                  <div className={styles.paginationPages}>
                    <button
                      type="button"
                      className={styles.pageCircleBtn}
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      aria-label={t('gallery_prev', 'Previous')}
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
                      aria-label={t('gallery_next', 'Next')}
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
                      <span>{t('filter_load_more', 'Load More')}</span>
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
          aria-label={t('filter_filters', 'Filters')}
        >
          <div className={styles.drawerPanel}>
            <div className={styles.drawerTopBar}>
              <span className={styles.sidebarTitle}>
                <SlidersHorizontal size={17} />
                {t('filter_filters', 'Filters')}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button type="button" onClick={resetAllFilters} className={styles.resetBtn}>
                  {t('filter_reset', 'Reset')}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label={t('modal_close', 'Close dialog')}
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
              {t('filter_show_results_prefix', 'Show')} {filteredItems.length}{' '}
              {filteredItems.length === 1
                ? t('filter_journey_single', 'Journey')
                : t('filter_journey_plural', 'Journeys')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { apiGet, apiPost, invalidateApiCacheByPrefix, USE_MOCK_DATA } from '@/api/client';
import type { SearchResultItem } from '@/lib/catalog';
import { getLocalizedValue } from '@/utils/localize';
import type {
  CreatePublicReviewPayload,
  Cruise,
  Destination,
  Experience,
  JournalArticle,
  PackageTour,
  Review,
  ReviewsSummary,
  SpecialOffer,
  SupportedLanguage,
  Tour,
} from '@/types';

// Dynamically loaded ONLY when VITE_USE_MOCK_DATA=true so 204 KB of static mock
// data is completely excluded from the live API initial bundle.
const loadMockCatalog = () => import('@/lib/catalog');

interface ListResponse<T> {
  data: T[];
  total: number;
}

interface SingleResponse<T> {
  data: T;
}

interface DestinationDetailResponse extends Destination {
  tours?: Tour[];
}

interface SearchApiResponse {
  query: string;
  type: string;
  total: number;
  results: {
    destinations: Destination[];
    tours: Tour[];
    packages: PackageTour[];
    cruises: Cruise[];
    experiences: Experience[];
    journal: JournalArticle[];
  };
}

function getLangParam(lang?: SupportedLanguage): Record<string, string> {
  return { lang: lang || 'en' };
}

export interface HomePageData {
  destinations: Destination[];
  tours: Tour[];
  packages: PackageTour[];
  cruises: Cruise[];
  reviews: Review[];
}

export async function fetchHomePageData(lang?: SupportedLanguage): Promise<HomePageData> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return {
      destinations: mock.getDestinations().slice(0, 6),
      tours: mock.getTours().slice(0, 4),
      packages: mock.getPackages().slice(0, 3),
      cruises: mock.getCruises().slice(0, 3),
      reviews: mock.getAboutData().reviews.slice(0, 6),
    };
  }
  const res = await apiGet<SingleResponse<HomePageData>>('/home', getLangParam(lang));
  return res.data;
}

export async function fetchDestinations(lang?: SupportedLanguage): Promise<Destination[]> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.getDestinations();
  }
  const res = await apiGet<ListResponse<Destination>>('/destinations', getLangParam(lang));
  return res.data;
}

export async function fetchDestinationBySlug(
  slug: string,
  lang?: SupportedLanguage
): Promise<{ destination: Destination; relatedTours: Tour[] } | null> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    const dest = mock.getDestinationBySlug(slug);
    if (!dest) return null;
    return { destination: dest, relatedTours: mock.getToursByDestination(dest.slug) };
  }

  try {
    const res = await apiGet<SingleResponse<DestinationDetailResponse>>(
      `/destinations/${slug}`,
      getLangParam(lang)
    );
    const { tours: relatedTours = [], ...destination } = res.data;
    return { destination, relatedTours };
  } catch {
    return null;
  }
}

export async function fetchTours(params?: {
  category?: string;
  destination?: string;
  featured?: boolean;
  lang?: SupportedLanguage;
}): Promise<Tour[]> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    let list = mock.getTours();
    if (params?.category && params.category !== 'all') {
      list = mock.getToursByCategory(params.category);
    }
    if (params?.destination && params.destination !== 'all') {
      const destMatches = new Set(mock.getToursByDestination(params.destination).map((t) => t.id));
      list = list.filter((t) => destMatches.has(t.id));
    }
    if (params?.featured !== undefined) {
      list = list.filter((t) => Boolean(t.featured) === params.featured);
    }
    return list;
  }

  const queryParams = {
    category: params?.category,
    destination: params?.destination,
    featured: params?.featured,
    ...(getLangParam(params?.lang) ?? {}),
  };
  const res = await apiGet<ListResponse<Tour>>('/tours', queryParams);
  return res.data;
}

export async function fetchTourBySlug(
  slug: string,
  lang?: SupportedLanguage
): Promise<Tour | null> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.getTourBySlug(slug) ?? null;
  }
  try {
    const res = await apiGet<SingleResponse<Tour>>(`/tours/${slug}`, getLangParam(lang));
    return res.data;
  } catch {
    return null;
  }
}

export async function fetchPackages(params?: {
  category?: string;
  featured?: boolean;
  lang?: SupportedLanguage;
}): Promise<PackageTour[]> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    let list = params?.category ? mock.getPackagesByCategory(params.category) : mock.getPackages();
    if (params?.featured !== undefined) {
      list = list.filter((p) => Boolean(p.featured) === params.featured);
    }
    return list;
  }

  const queryParams = {
    category: params?.category,
    featured: params?.featured,
    ...(getLangParam(params?.lang) ?? {}),
  };
  const res = await apiGet<ListResponse<PackageTour>>('/packages', queryParams);
  return res.data;
}

export async function fetchPackageBySlug(
  slug: string,
  lang?: SupportedLanguage
): Promise<PackageTour | null> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.getPackageBySlug(slug) ?? null;
  }
  try {
    const res = await apiGet<SingleResponse<PackageTour>>(`/packages/${slug}`, getLangParam(lang));
    return res.data;
  } catch {
    return null;
  }
}

export async function fetchCruises(params?: {
  type?: string;
  featured?: boolean;
  lang?: SupportedLanguage;
}): Promise<Cruise[]> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    let list = params?.type ? mock.getCruisesByType(params.type) : mock.getCruises();
    if (params?.featured !== undefined) {
      list = list.filter((c) => Boolean(c.featured) === params.featured);
    }
    return list;
  }

  const queryParams = {
    type: params?.type,
    featured: params?.featured,
    ...(getLangParam(params?.lang) ?? {}),
  };
  const res = await apiGet<ListResponse<Cruise>>('/cruises', queryParams);
  return res.data;
}

export async function fetchCruiseBySlug(
  slug: string,
  lang?: SupportedLanguage
): Promise<Cruise | null> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.getCruiseBySlug(slug) ?? null;
  }
  try {
    const res = await apiGet<SingleResponse<Cruise>>(`/cruises/${slug}`, getLangParam(lang));
    return res.data;
  } catch {
    return null;
  }
}

export async function fetchExperiences(params?: {
  category?: string;
  destination?: string;
  featured?: boolean;
  lang?: SupportedLanguage;
}): Promise<Experience[]> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    let list = params?.category
      ? mock.getExperiencesByCategory(params.category)
      : mock.getExperiences();
    if (params?.featured !== undefined) {
      list = list.filter((e) => Boolean(e.featured) === params.featured);
    }
    return list;
  }

  const queryParams = {
    category: params?.category,
    destination: params?.destination,
    featured: params?.featured,
    ...(getLangParam(params?.lang) ?? {}),
  };
  const res = await apiGet<ListResponse<Experience>>('/experiences', queryParams);
  return res.data;
}

export async function fetchExperienceBySlug(
  slug: string,
  lang?: SupportedLanguage
): Promise<Experience | null> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.getExperienceBySlug(slug) ?? null;
  }
  try {
    const res = await apiGet<SingleResponse<Experience>>(
      `/experiences/${slug}`,
      getLangParam(lang)
    );
    return res.data;
  } catch {
    return null;
  }
}

export async function fetchJournalArticles(params?: {
  category?: string;
  lang?: SupportedLanguage;
}): Promise<JournalArticle[]> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.getArticles();
  }
  const queryParams = {
    category: params?.category,
    ...(getLangParam(params?.lang) ?? {}),
  };
  const res = await apiGet<ListResponse<JournalArticle>>('/journal', queryParams);
  return res.data;
}

export async function fetchJournalArticleBySlug(
  slug: string,
  lang?: SupportedLanguage
): Promise<JournalArticle | null> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.getArticleBySlug(slug) ?? null;
  }
  try {
    const res = await apiGet<SingleResponse<JournalArticle>>(
      `/journal/${slug}`,
      getLangParam(lang)
    );
    return res.data;
  } catch {
    return null;
  }
}

export async function fetchSpecialOffers(lang?: SupportedLanguage): Promise<SpecialOffer[]> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.getSpecialOffers();
  }
  const res = await apiGet<ListResponse<SpecialOffer>>('/special-offers', getLangParam(lang));
  return res.data;
}

interface ReviewsListResponse extends ListResponse<Review> {
  meta?: ReviewsSummary;
}

export function computeLocalReviewsSummary(reviews: Review[]): ReviewsSummary {
  const ratingBreakdown: ReviewsSummary['ratingBreakdown'] = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const rev of reviews) {
    const clamped = Math.min(5, Math.max(1, Math.round(rev.rating || 5))) as 1 | 2 | 3 | 4 | 5;
    ratingBreakdown[clamped] += 1;
    sum += Number(rev.rating) || 0;
  }
  const totalCount = reviews.length;
  const averageRating = totalCount > 0 ? Math.round((sum / totalCount) * 10) / 10 : 0;
  return { averageRating, totalCount, ratingBreakdown };
}

export async function fetchReviewsWithSummary(params?: {
  targetType?: string;
  targetId?: string;
  featured?: boolean;
  limit?: number;
  sort?: 'recent' | 'highest';
  lang?: SupportedLanguage;
}): Promise<{ reviews: Review[]; summary: ReviewsSummary }> {
  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    const list = mock.getAboutData().reviews;
    return { reviews: list, summary: computeLocalReviewsSummary(list) };
  }
  const queryParams = {
    targetType: params?.targetType,
    targetId: params?.targetId,
    featured: params?.featured,
    limit: params?.limit,
    sort: params?.sort,
    ...(getLangParam(params?.lang) ?? {}),
  };
  const res = await apiGet<ReviewsListResponse>('/reviews', queryParams);
  const reviews = res.data ?? [];
  const summary = res.meta ?? computeLocalReviewsSummary(reviews);
  return { reviews, summary };
}

export async function fetchReviews(params?: {
  targetType?: string;
  targetId?: string;
  featured?: boolean;
  limit?: number;
  sort?: 'recent' | 'highest';
  lang?: SupportedLanguage;
}): Promise<Review[]> {
  const { reviews } = await fetchReviewsWithSummary(params);
  return reviews;
}

export async function submitPublicReview(
  payload: CreatePublicReviewPayload
): Promise<{ review: Review; approved: boolean; message: string }> {
  const res = await apiPost<{ data: Review; approved?: boolean; message?: string }>(
    '/reviews',
    payload
  );
  invalidateApiCacheByPrefix('/reviews');
  return {
    review: res.data,
    approved: res.approved !== false,
    message: res.message || 'Thank you for sharing your review!',
  };
}

export async function searchCatalogApi(
  query: string,
  type: 'all' | 'destination' | 'tour' | 'package' | 'cruise' | 'experience' | 'journal' = 'all',
  lang: SupportedLanguage = 'en'
): Promise<SearchResultItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (USE_MOCK_DATA) {
    const mock = await loadMockCatalog();
    return mock.searchCatalog(trimmed);
  }

  const res = await apiGet<SearchApiResponse>('/search', {
    q: trimmed,
    type,
    ...(getLangParam(lang) ?? {}),
  });
  const items: SearchResultItem[] = [];

  for (const d of res.results.destinations) {
    items.push({
      id: d.id,
      slug: d.slug,
      title: getLocalizedValue(d, 'name', lang),
      category: getLocalizedValue(d, 'category', lang),
      snippet:
        getLocalizedValue(d, 'shortDescription', lang) || getLocalizedValue(d, 'tagline', lang),
      image: d.image,
      url: `/destinations/${d.slug}`,
      type: 'Destination',
      translations: d.translations,
    });
  }

  for (const t of res.results.tours) {
    items.push({
      id: t.id,
      slug: t.slug,
      title: getLocalizedValue(t, 'title', lang),
      category: getLocalizedValue(t, 'category', lang),
      snippet:
        getLocalizedValue(t, 'subheadline', lang) ||
        getLocalizedValue(t, 'overview', lang) ||
        getLocalizedValue(t, 'description', lang).slice(0, 120),
      image: t.image,
      url: `/tours/${t.slug}`,
      type: 'Tour',
      translations: t.translations,
    });
  }

  for (const p of res.results.packages) {
    items.push({
      id: p.id,
      slug: p.slug,
      title: getLocalizedValue(p, 'title', lang),
      category: getLocalizedValue(p, 'category', lang),
      snippet: getLocalizedValue(p, 'route', lang),
      image: p.image,
      url: `/packages/${p.slug}`,
      type: 'Package',
      translations: p.translations,
    });
  }

  for (const c of res.results.cruises) {
    items.push({
      id: c.id,
      slug: c.slug,
      title: getLocalizedValue(c, 'title', lang),
      category: getLocalizedValue(c, 'cruiseType', lang),
      snippet: `${getLocalizedValue(c, 'route', lang)} • ${getLocalizedValue(c, 'duration', lang)}`,
      image: c.image,
      url: `/nile-cruises/${c.slug}`,
      type: 'Cruise',
      translations: c.translations,
    });
  }

  for (const e of res.results.experiences) {
    items.push({
      id: e.id,
      slug: e.slug,
      title: getLocalizedValue(e, 'title', lang),
      category: getLocalizedValue(e, 'category', lang),
      snippet: `${getLocalizedValue(e, 'location', lang)} • ${getLocalizedValue(e, 'duration', lang)}`,
      image: e.image,
      url: `/experiences/${e.slug}`,
      type: 'Experience',
      translations: e.translations,
    });
  }

  for (const a of res.results.journal) {
    items.push({
      id: a.id,
      slug: a.slug,
      title: getLocalizedValue(a, 'title', lang),
      category: getLocalizedValue(a, 'category', lang),
      snippet: getLocalizedValue(a, 'excerpt', lang),
      image: a.image,
      url: `/journal/${a.slug}`,
      type: 'Article',
      translations: a.translations,
    });
  }

  return items;
}

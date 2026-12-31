import type { SupportedLanguage } from '@/config/languages';
import {
  SITE_URL,
  VERIFIED_BUSINESS,
  buildCanonicalUrl,
  truncateMetaDescription,
} from '@/config/seo';
import type {
  Cruise,
  Destination,
  Experience,
  JournalArticle,
  PackageTour,
  ReviewsSummary,
  Tour,
} from '@/types';

export type JsonLdObject = Record<string, unknown>;

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/**
 * Converts a date string (ISO timestamp, YYYY-MM-DD, or "November 2026") into an ISO date
 * string suitable for Schema.org datePublished, or returns undefined if unparseable.
 */
export function toIsoDate(value?: string | null): string | undefined {
  if (!value || typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }

  // Handle editorial month-year strings like "November 2026"
  const monthYear = /^([A-Za-z]+)\s+(\d{4})$/.exec(trimmed);
  if (monthYear) {
    const parsed = new Date(`${monthYear[1]} 1, ${monthYear[2]} UTC`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return undefined;
}

/**
 * Global Organization / TravelAgency + WebSite graph using ONLY verified data.
 */
export function buildGlobalSiteGraph(lang: SupportedLanguage): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['TravelAgency', 'Organization'],
        '@id': ORGANIZATION_ID,
        name: VERIFIED_BUSINESS.name,
        url: VERIFIED_BUSINESS.url,
        logo: {
          '@type': 'ImageObject',
          url: VERIFIED_BUSINESS.logo,
        },
        email: VERIFIED_BUSINESS.email,
        telephone: VERIFIED_BUSINESS.telephone,
        address: {
          '@type': 'PostalAddress',
          ...VERIFIED_BUSINESS.address,
        },
        areaServed: {
          '@type': 'Country',
          name: 'Egypt',
        },
        knowsLanguage: ['en', 'ar', 'de', 'fr', 'es', 'ja', 'ru'],
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: VERIFIED_BUSINESS.name,
        url: `${SITE_URL}/`,
        inLanguage: lang,
        publisher: {
          '@id': ORGANIZATION_ID,
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export interface BreadcrumbSchemaInput {
  name: string;
  path?: string;
}

export function buildBreadcrumbListSchema(
  items: BreadcrumbSchemaInput[],
  lang: SupportedLanguage
): JsonLdObject {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items
      .filter((item) => item.name && item.name.trim().length > 0)
      .map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name.trim(),
        ...(item.path ? { item: buildCanonicalUrl(item.path, lang) } : {}),
      })),
  };
}

export function buildDestinationSchema(params: {
  destination: Destination;
  name: string;
  description: string;
  highlights: string[];
  lang: SupportedLanguage;
  homeLabel: string;
  destinationsLabel: string;
}): JsonLdObject {
  const { destination, name, description, highlights, lang, homeLabel, destinationsLabel } = params;
  const pagePath = `/destinations/${destination.slug || destination.id}`;
  const url = buildCanonicalUrl(pagePath, lang);
  const image = destination.heroImage || destination.image;

  const destNode: JsonLdObject = {
    '@type': 'TouristDestination',
    '@id': `${url}#destination`,
    name,
    description: truncateMetaDescription(description, 320),
    url,
    inLanguage: lang,
    ...(image ? { image } : {}),
    containedInPlace: {
      '@type': 'Country',
      name: 'Egypt',
    },
  };

  const validHighlights = highlights.map((h) => h.trim()).filter(Boolean).slice(0, 12);
  if (validHighlights.length > 0) {
    destNode.includesAttraction = validHighlights.map((highlight) => ({
      '@type': 'TouristAttraction',
      name: highlight,
    }));
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      destNode,
      buildBreadcrumbListSchema(
        [
          { name: homeLabel, path: '/' },
          { name: destinationsLabel, path: '/destinations' },
          { name, path: pagePath },
        ],
        lang
      ),
    ],
  };
}

export interface TouristTripSchemaParams {
  path: string;
  name: string;
  description: string;
  image?: string;
  touristType?: string;
  price?: number;
  itinerarySteps?: Array<{ name: string; description?: string }>;
  breadcrumbs: BreadcrumbSchemaInput[];
  lang: SupportedLanguage;
}

/**
 * Builds a strict Schema.org TouristTrip + BreadcrumbList graph.
 * Emits Offer ONLY when a real positive price exists; never emits fabricated ratings.
 */
export function buildTouristTripSchema(params: TouristTripSchemaParams): JsonLdObject {
  const { path, name, description, image, touristType, price, itinerarySteps, breadcrumbs, lang } =
    params;
  const url = buildCanonicalUrl(path, lang);

  const tripNode: JsonLdObject = {
    '@type': 'TouristTrip',
    '@id': `${url}#trip`,
    name,
    description: truncateMetaDescription(description, 320),
    url,
    inLanguage: lang,
    ...(image ? { image } : {}),
    ...(touristType ? { touristType } : {}),
    provider: {
      '@id': ORGANIZATION_ID,
    },
  };

  if (typeof price === 'number' && Number.isFinite(price) && price > 0) {
    tripNode.offers = {
      '@type': 'Offer',
      price: Number(price.toFixed(2)),
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url,
    };
  }

  const cleanedSteps = (itinerarySteps ?? [])
    .filter((step) => step.name && step.name.trim().length > 0)
    .slice(0, 15);
  if (cleanedSteps.length > 0) {
    tripNode.itinerary = {
      '@type': 'ItemList',
      numberOfItems: cleanedSteps.length,
      itemListElement: cleanedSteps.map((step, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: step.name.trim(),
        ...(step.description?.trim()
          ? { description: truncateMetaDescription(step.description, 220) }
          : {}),
      })),
    };
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [tripNode, buildBreadcrumbListSchema(breadcrumbs, lang)],
  };
}

export function buildTourGraph(params: {
  tour: Tour;
  title: string;
  description: string;
  category: string;
  lang: SupportedLanguage;
  homeLabel: string;
  toursLabel: string;
  cityLabel?: string;
  itinerarySteps?: Array<{ name: string; description?: string }>;
}): JsonLdObject {
  const path = `/tours/${params.tour.slug || params.tour.id}`;
  const breadcrumbs: BreadcrumbSchemaInput[] = [
    { name: params.homeLabel, path: '/' },
    { name: params.toursLabel, path: '/tours' },
  ];
  if (params.cityLabel && params.tour.destinationSlug) {
    breadcrumbs.push({
      name: params.cityLabel,
      path: `/destinations/${params.tour.destinationSlug}`,
    });
  }
  breadcrumbs.push({ name: params.title, path });

  return buildTouristTripSchema({
    path,
    name: params.title,
    description: params.description,
    image: params.tour.image,
    touristType: params.category || 'Private Tour',
    price: params.tour.price,
    itinerarySteps: params.itinerarySteps,
    breadcrumbs,
    lang: params.lang,
  });
}

export function buildPackageGraph(params: {
  pkg: PackageTour;
  title: string;
  description: string;
  category: string;
  lang: SupportedLanguage;
  homeLabel: string;
  packagesLabel: string;
  itinerarySteps?: Array<{ name: string; description?: string }>;
}): JsonLdObject {
  const path = `/packages/${params.pkg.slug || params.pkg.id}`;
  return buildTouristTripSchema({
    path,
    name: params.title,
    description: params.description,
    image: params.pkg.image,
    touristType: params.category || 'Multi-Day Tour Package',
    price: params.pkg.price,
    itinerarySteps: params.itinerarySteps,
    breadcrumbs: [
      { name: params.homeLabel, path: '/' },
      { name: params.packagesLabel, path: '/packages' },
      { name: params.title, path },
    ],
    lang: params.lang,
  });
}

export function buildCruiseGraph(params: {
  cruise: Cruise;
  title: string;
  description: string;
  cruiseType: string;
  lang: SupportedLanguage;
  homeLabel: string;
  cruisesLabel: string;
  itinerarySteps?: Array<{ name: string; description?: string }>;
}): JsonLdObject {
  const path = `/nile-cruises/${params.cruise.slug || params.cruise.id}`;
  return buildTouristTripSchema({
    path,
    name: params.title,
    description: params.description,
    image: params.cruise.image,
    touristType: params.cruiseType || 'Nile Cruise',
    price: params.cruise.price,
    itinerarySteps: params.itinerarySteps,
    breadcrumbs: [
      { name: params.homeLabel, path: '/' },
      { name: params.cruisesLabel, path: '/nile-cruises' },
      { name: params.title, path },
    ],
    lang: params.lang,
  });
}

export function buildExperienceGraph(params: {
  experience: Experience;
  title: string;
  description: string;
  category: string;
  lang: SupportedLanguage;
  homeLabel: string;
  experiencesLabel: string;
  highlights?: string[];
}): JsonLdObject {
  const path = `/experiences/${params.experience.slug || params.experience.id}`;
  return buildTouristTripSchema({
    path,
    name: params.title,
    description: params.description,
    image: params.experience.image,
    touristType: params.category || 'Egyptian Experience',
    price: params.experience.price,
    itinerarySteps: (params.highlights ?? []).map((h) => ({ name: h })),
    breadcrumbs: [
      { name: params.homeLabel, path: '/' },
      { name: params.experiencesLabel, path: '/experiences' },
      { name: params.title, path },
    ],
    lang: params.lang,
  });
}

export function buildArticleGraph(params: {
  article: JournalArticle;
  title: string;
  description: string;
  lang: SupportedLanguage;
  homeLabel: string;
  journalLabel: string;
}): JsonLdObject {
  const { article, title, description, lang, homeLabel, journalLabel } = params;
  const path = `/journal/${article.slug || article.id}`;
  const url = buildCanonicalUrl(path, lang);
  const datePublished = toIsoDate(article.publishedAt || article.date);
  const authorName = article.author?.trim() || VERIFIED_BUSINESS.name;

  const articleNode: JsonLdObject = {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: title,
    description: truncateMetaDescription(description, 260),
    url,
    inLanguage: lang,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    ...(article.image ? { image: article.image } : {}),
    ...(datePublished ? { datePublished } : {}),
    author: {
      '@type': 'Person',
      name: authorName,
    },
    publisher: {
      '@id': ORGANIZATION_ID,
    },
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      articleNode,
      buildBreadcrumbListSchema(
        [
          { name: homeLabel, path: '/' },
          { name: journalLabel, path: '/journal' },
          { name: title, path },
        ],
        lang
      ),
    ],
  };
}

export function buildFaqPageGraph(params: {
  faqs: Array<{ question: string; answer: string }>;
  lang: SupportedLanguage;
  homeLabel: string;
  faqLabel: string;
}): JsonLdObject {
  const { faqs, lang, homeLabel, faqLabel } = params;
  const url = buildCanonicalUrl('/faq', lang);
  const validFaqs = faqs.filter(
    (item) => item.question?.trim().length > 0 && item.answer?.trim().length > 0
  );

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        url,
        inLanguage: lang,
        mainEntity: validFaqs.map((item) => ({
          '@type': 'Question',
          name: item.question.trim(),
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer.trim(),
          },
        })),
      },
      buildBreadcrumbListSchema(
        [
          { name: homeLabel, path: '/' },
          { name: faqLabel, path: '/faq' },
        ],
        lang
      ),
    ],
  };
}

/**
 * Emits CollectionPage + ItemList + BreadcrumbList for major catalog hubs.
 */
export function buildCollectionPageGraph(params: {
  path: string;
  name: string;
  description: string;
  items: Array<{ name: string; path: string }>;
  lang: SupportedLanguage;
  homeLabel: string;
}): JsonLdObject {
  const { path, name, description, items, lang, homeLabel } = params;
  const url = buildCanonicalUrl(path, lang);
  const listItems = items.filter((item) => item.name && item.path).slice(0, 50);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#collection`,
        name,
        description: truncateMetaDescription(description, 260),
        url,
        inLanguage: lang,
        isPartOf: { '@id': WEBSITE_ID },
        ...(listItems.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: listItems.length,
                itemListElement: listItems.map((item, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: item.name,
                  url: buildCanonicalUrl(item.path, lang),
                })),
              },
            }
          : {}),
      },
      buildBreadcrumbListSchema(
        [
          { name: homeLabel, path: '/' },
          { name, path },
        ],
        lang
      ),
    ],
  };
}

/**
 * Emits TravelAgency AggregateRating ONLY when backed by genuine live review records (totalCount > 0).
 */
export function buildReviewsPageGraph(params: {
  summary: ReviewsSummary;
  lang: SupportedLanguage;
  homeLabel: string;
  reviewsLabel: string;
}): JsonLdObject {
  const { summary, lang, homeLabel, reviewsLabel } = params;
  const graph: JsonLdObject[] = [
    buildBreadcrumbListSchema(
      [
        { name: homeLabel, path: '/' },
        { name: reviewsLabel, path: '/reviews' },
      ],
      lang
    ),
  ];

  if (summary.totalCount > 0 && summary.averageRating > 0) {
    graph.unshift({
      '@type': 'TravelAgency',
      '@id': ORGANIZATION_ID,
      name: VERIFIED_BUSINESS.name,
      url: VERIFIED_BUSINESS.url,
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: Number(summary.averageRating.toFixed(1)),
        bestRating: 5,
        worstRating: 1,
        reviewCount: summary.totalCount,
      },
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

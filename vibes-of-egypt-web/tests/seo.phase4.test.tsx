import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { SUPPORTED_LANGUAGES } from '../src/config/languages';
import {
  SITE_URL,
  buildCanonicalUrl,
  buildHreflangAlternates,
  extractLocaleFromPathname,
  formatPageTitle,
  localizePath,
  normalizePathname,
  truncateMetaDescription,
} from '../src/config/seo';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import { usePageMeta } from '../src/hooks/usePageMeta';
import { DetailNotFound } from '../src/components/common/DetailNotFound';
import NotFoundPage from '../src/pages/NotFoundPage';
import SearchPage from '../src/pages/SearchPage';
import {
  buildArticleGraph,
  buildDestinationSchema,
  buildFaqPageGraph,
  buildGlobalSiteGraph,
  buildReviewsPageGraph,
  buildTourGraph,
  toIsoDate,
} from '../src/utils/structuredData';
import type { Destination, JournalArticle, Tour } from '../src/types';

function resetHead() {
  document.title = '';
  document
    .querySelectorAll(
      'meta[name="description"], meta[name="robots"], meta[property^="og:"], meta[name^="twitter:"], meta[property^="twitter:"], link[rel="canonical"], link[rel="alternate"][hreflang], script[type="application/ld+json"]'
    )
    .forEach((el) => el.remove());
}

describe('SEO Config & Canonical URL Normalization (src/config/seo.ts)', () => {
  it('normalizes pathnames by stripping queries, hashes, duplicate slashes, and trailing slashes', () => {
    expect(normalizePathname('/')).toBe('/');
    expect(normalizePathname('/tours/')).toBe('/tours');
    expect(normalizePathname('//destinations//cairo-giza/?utm=1#top')).toBe('/destinations/cairo-giza');
  });

  it('extracts locale prefixes and detects explicit /en default prefix', () => {
    expect(extractLocaleFromPathname('/')).toEqual({
      lang: null,
      basePath: '/',
      isExplicitDefault: false,
    });
    expect(extractLocaleFromPathname('/ar/destinations')).toEqual({
      lang: 'ar',
      basePath: '/destinations',
      isExplicitDefault: false,
    });
    expect(extractLocaleFromPathname('/de')).toEqual({
      lang: 'de',
      basePath: '/',
      isExplicitDefault: false,
    });
    expect(extractLocaleFromPathname('/en/tours')).toEqual({
      lang: 'en',
      basePath: '/tours',
      isExplicitDefault: true,
    });
  });

  it('localizes internal links while keeping English unprefixed and external URLs untouched', () => {
    expect(localizePath('/destinations/luxor', 'en')).toBe('/destinations/luxor');
    expect(localizePath('/destinations/luxor', 'ar')).toBe('/ar/destinations/luxor');
    expect(localizePath('/ar/destinations/luxor', 'de')).toBe('/de/destinations/luxor');
    expect(localizePath('/ar/destinations/luxor', 'en')).toBe('/destinations/luxor');
    expect(localizePath('/plan-your-trip?type=tour&slug=giza#form', 'fr')).toBe(
      '/fr/plan-your-trip?type=tour&slug=giza#form'
    );
    expect(localizePath('https://wa.me/201010004831', 'ar')).toBe('https://wa.me/201010004831');
    expect(localizePath('mailto:info@vibesofegypt.com', 'ar')).toBe('mailto:info@vibesofegypt.com');
  });

  it('builds canonical HTTPS URLs pinned to SITE_URL without leaking localhost or vercel hostnames', () => {
    expect(buildCanonicalUrl('/', 'en')).toBe(`${SITE_URL}/`);
    expect(buildCanonicalUrl('/tours/', 'en')).toBe(`${SITE_URL}/tours`);
    expect(buildCanonicalUrl('/tours', 'ar')).toBe(`${SITE_URL}/ar/tours`);
    expect(buildCanonicalUrl('/', 'ja')).toBe(`${SITE_URL}/ja`);
  });

  it('produces complete, bidirectional hreflang alternates for all 7 locales plus x-default', () => {
    const enAlts = buildHreflangAlternates('/destinations/cairo-giza');
    const arAlts = buildHreflangAlternates('/ar/destinations/cairo-giza');

    expect(enAlts).toHaveLength(SUPPORTED_LANGUAGES.length + 1);
    expect(arAlts).toEqual(enAlts);

    const byLang = Object.fromEntries(enAlts.map((a) => [a.hreflang, a.href]));
    expect(byLang.en).toBe(`${SITE_URL}/destinations/cairo-giza`);
    expect(byLang['x-default']).toBe(byLang.en);
    expect(byLang.ar).toBe(`${SITE_URL}/ar/destinations/cairo-giza`);
    expect(byLang.de).toBe(`${SITE_URL}/de/destinations/cairo-giza`);
    expect(byLang.ru).toBe(`${SITE_URL}/ru/destinations/cairo-giza`);
  });

  it('formats page titles without duplicate brand suffixes and trims long meta descriptions cleanly', () => {
    expect(formatPageTitle('About Vibes of Egypt — Our Story')).toBe(
      'About Vibes of Egypt — Our Story'
    );
    expect(formatPageTitle('Destinations of Egypt')).toBe('Destinations of Egypt | Vibes of Egypt');

    const longDesc =
      'Begin your private Egyptologist-led journey across the Giza Plateau, the Great Sphinx, the Valley Temple, and the Grand Egyptian Museum with skip-the-line privileges and luxury air-conditioned transport included throughout the day.';
    const trimmed = truncateMetaDescription(longDesc, 160);
    expect(trimmed.length).toBeLessThanOrEqual(160);
    expect(trimmed.endsWith('…')).toBe(true);
  });
});

describe('Schema.org JSON-LD Structured Data (src/utils/structuredData.ts)', () => {
  it('builds valid global TravelAgency/Organization + WebSite SearchAction without unverified social URLs', () => {
    const graph = buildGlobalSiteGraph('en');
    expect(graph['@context']).toBe('https://schema.org');
    const nodes = graph['@graph'] as Array<Record<string, unknown>>;
    expect(nodes).toHaveLength(2);

    const org = nodes[0];
    expect(org['@type']).toEqual(['TravelAgency', 'Organization']);
    expect(org.email).toBe('info@vibesofegypt.com');
    expect(org.sameAs).toBeUndefined();

    const website = nodes[1];
    expect(website['@type']).toBe('WebSite');
    expect(website.potentialAction).toBeDefined();
  });

  it('builds TouristTrip with Offer only when price > 0 and never emits fabricated ratings', () => {
    const tour: Tour = {
      id: 't1',
      slug: 'giza-pyramids-sphinx-grand-museum-day',
      title: 'Giza Pyramids & GEM Private Day',
      category: 'Private Tour',
      duration: '8 Hours',
      price: 185,
      rating: 4.9,
      image: 'https://example.com/giza.jpg',
      description: 'Private tour of Giza.',
      highlights: ['Great Pyramid'],
      included: ['Egyptologist'],
      excluded: [],
      itinerary: [{ title: 'Giza Plateau', desc: 'Explore the Great Pyramids.' }],
    };

    const schema = buildTourGraph({
      tour,
      title: tour.title,
      description: tour.description,
      category: tour.category,
      lang: 'en',
      homeLabel: 'Home',
      toursLabel: 'Tours',
      itinerarySteps: [{ name: 'Giza Plateau', description: 'Explore the Great Pyramids.' }],
    });

    const nodes = schema['@graph'] as Array<Record<string, unknown>>;
    const trip = nodes.find((n) => n['@type'] === 'TouristTrip')!;
    expect(trip).toBeDefined();
    expect(trip.aggregateRating).toBeUndefined();
    expect(trip.offers).toMatchObject({
      '@type': 'Offer',
      price: 185,
      priceCurrency: 'USD',
    });

    const zeroPriceSchema = buildTourGraph({
      tour: { ...tour, price: 0 },
      title: tour.title,
      description: tour.description,
      category: tour.category,
      lang: 'en',
      homeLabel: 'Home',
      toursLabel: 'Tours',
    });
    const zeroTrip = (zeroPriceSchema['@graph'] as Array<Record<string, unknown>>).find(
      (n) => n['@type'] === 'TouristTrip'
    )!;
    expect(zeroTrip.offers).toBeUndefined();
  });

  it('builds TouristDestination, Article (ISO datePublished), FAQPage, and real-only Reviews AggregateRating', () => {
    const dest: Destination = {
      id: 'd1',
      slug: 'luxor',
      name: 'Luxor',
      tagline: 'Open-Air Museum',
      category: 'Ancient Wonders',
      image: 'https://example.com/luxor.jpg',
      heroImage: 'https://example.com/luxor-hero.jpg',
      tourCount: 5,
      startingPrice: 120,
      description: 'Ancient Thebes.',
      highlights: ['Karnak Temple', 'Valley of the Kings'],
      gallery: [],
      bestTimeToVisit: 'Oct - Apr',
    };
    const destGraph = buildDestinationSchema({
      destination: dest,
      name: 'Luxor',
      description: 'Ancient Thebes.',
      highlights: dest.highlights,
      lang: 'de',
      homeLabel: 'Startseite',
      destinationsLabel: 'Reiseziele',
    });
    const destNode = (destGraph['@graph'] as Array<Record<string, unknown>>)[0];
    expect(destNode['@type']).toBe('TouristDestination');
    expect(destNode.url).toBe(`${SITE_URL}/de/destinations/luxor`);

    const article: JournalArticle = {
      id: 'a1',
      slug: 'nile-guide',
      title: 'Nile Sailing Guide',
      excerpt: 'How to choose a cruise.',
      image: 'https://example.com/nile.jpg',
      category: 'Luxury Sailing',
      readTime: '5 min',
      date: 'November 2026',
      author: 'Editorial Board',
      content: ['Paragraph one.'],
    };
    const articleGraph = buildArticleGraph({
      article,
      title: article.title,
      description: article.excerpt,
      lang: 'en',
      homeLabel: 'Home',
      journalLabel: 'Travel Journal',
    });
    const articleNode = (articleGraph['@graph'] as Array<Record<string, unknown>>)[0];
    expect(articleNode['@type']).toBe('Article');
    expect(articleNode.datePublished).toBe('2026-11-01');
    expect(toIsoDate('not-a-date')).toBeUndefined();

    const faqGraph = buildFaqPageGraph({
      faqs: [{ question: 'Are tours private?', answer: 'Yes, 100% private.' }],
      lang: 'en',
      homeLabel: 'Home',
      faqLabel: 'FAQ',
    });
    const faqNode = (faqGraph['@graph'] as Array<Record<string, unknown>>)[0];
    expect(faqNode['@type']).toBe('FAQPage');
    expect((faqNode.mainEntity as unknown[]).length).toBe(1);

    const emptyReviewsGraph = buildReviewsPageGraph({
      summary: { averageRating: 0, totalCount: 0, ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
      lang: 'en',
      homeLabel: 'Home',
      reviewsLabel: 'Reviews',
    });
    expect(
      (emptyReviewsGraph['@graph'] as Array<Record<string, unknown>>).some(
        (n) => n['@type'] === 'TravelAgency'
      )
    ).toBe(false);

    const liveReviewsGraph = buildReviewsPageGraph({
      summary: { averageRating: 4.9, totalCount: 12, ratingBreakdown: { 5: 11, 4: 1, 3: 0, 2: 0, 1: 0 } },
      lang: 'en',
      homeLabel: 'Home',
      reviewsLabel: 'Reviews',
    });
    const agencyNode = (liveReviewsGraph['@graph'] as Array<Record<string, unknown>>).find(
      (n) => n['@type'] === 'TravelAgency'
    )!;
    expect(agencyNode.aggregateRating).toMatchObject({
      '@type': 'AggregateRating',
      ratingValue: 4.9,
      reviewCount: 12,
    });
  });
});

function SampleIndexableRoute() {
  const { language } = useLanguage();
  usePageMeta({
    title: 'Destinations of Egypt',
    description: 'Discover Egypt from Cairo to Aswan.',
  });
  return <div data-testid="route-lang">{language}</div>;
}

describe('DOM SEO Behavior (usePageMeta, multilingual routes, noindex guards)', () => {
  beforeEach(() => {
    resetHead();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  it('syncs <html lang/dir>, canonical, og:locale, twitter:image (name=), and 8 hreflang links on /ar/destinations', async () => {
    // Seed a legacy malformed property="twitter:image" tag to prove cleanup
    const legacyTw = document.createElement('meta');
    legacyTw.setAttribute('property', 'twitter:image');
    legacyTw.content = 'https://legacy.example/img.jpg';
    document.head.appendChild(legacyTw);

    render(
      <MemoryRouter initialEntries={['/ar/destinations']}>
        <LanguageProvider>
          <Routes>
            <Route path="/ar/destinations" element={<SampleIndexableRoute />} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('route-lang')).toHaveTextContent('ar');
    });

    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${SITE_URL}/ar/destinations`
    );
    expect(document.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe(
      'ar_EG'
    );
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'index, follow'
    );
    expect(document.querySelectorAll('meta[property="twitter:image"]')).toHaveLength(0);
    expect(document.querySelector('meta[name="twitter:image"]')?.getAttribute('content')).toContain(
      'https://'
    );

    const hreflangs = [...document.querySelectorAll('link[rel="alternate"][hreflang]')];
    expect(hreflangs).toHaveLength(8);
    expect(
      hreflangs.find((el) => el.getAttribute('hreflang') === 'x-default')?.getAttribute('href')
    ).toBe(`${SITE_URL}/destinations`);
  });

  it('marks NotFoundPage and DetailNotFound as noindex, nofollow with zero canonical/hreflang and renders <h1>', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/missing-page']}>
        <LanguageProvider>
          <NotFoundPage />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow'
    );
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(0);
    expect(document.querySelectorAll('link[rel="alternate"][hreflang]')).toHaveLength(0);
    unmount();

    resetHead();
    render(
      <MemoryRouter initialEntries={['/tours/invalid-slug']}>
        <LanguageProvider>
          <DetailNotFound
            title="Tour Not Found"
            description="Could not locate this tour."
            ctaLabel="Return to Tours"
            ctaTo="/tours"
          />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Tour Not Found' })).toBeInTheDocument();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow'
    );
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(0);
    expect(document.querySelectorAll('link[rel="alternate"][hreflang]')).toHaveLength(0);
  });

  it('marks SearchPage as noindex, follow with canonical /search and omits hreflang', () => {
    render(
      <MemoryRouter initialEntries={['/search?q=cairo']}>
        <LanguageProvider>
          <SearchPage />
        </LanguageProvider>
      </MemoryRouter>
    );

    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, follow'
    );
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${SITE_URL}/search`
    );
    expect(document.querySelectorAll('link[rel="alternate"][hreflang]')).toHaveLength(0);
  });
});

describe('Static Sitemap XML & Robots.txt Validation', () => {
  const webRoot = path.resolve(__dirname, '..');
  const adminRoot = path.resolve(webRoot, '..', 'vibes-of-egypt-admin');

  it('validates public/sitemap.xml well-formedness, canonical exclusions, and 8-way hreflang reciprocity', () => {
    const xml = fs.readFileSync(path.join(webRoot, 'public', 'sitemap.xml'), 'utf8');
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');

    const urlBlocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
    expect(urlBlocks.length).toBeGreaterThanOrEqual(700);

    const locs = new Set<string>();
    for (const block of urlBlocks) {
      const locMatch = /<loc>([^<]+)<\/loc>/.exec(block);
      expect(locMatch).not.toBeNull();
      const loc = locMatch![1];

      expect(loc.startsWith('https://vibesofegypt.com')).toBe(true);
      expect(loc).not.toContain('/search');
      expect(loc).not.toContain('/admin');
      expect(loc).not.toContain('/login');
      expect(loc).not.toContain('?');
      expect(locs.has(loc), `Duplicate <loc> in sitemap.xml: ${loc}`).toBe(false);
      locs.add(loc);

      expect(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(block)).toBe(true);

      const links = [
        ...block.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g),
      ];
      expect(links).toHaveLength(8);
      const hrefs = links.map((l) => l[2]);
      expect(hrefs).toContain(loc); // self-referencing
      expect(links.some((l) => l[1] === 'x-default')).toBe(true);
    }

    // Must cover core detail sections
    expect([...locs].some((u) => u.includes('/tours/'))).toBe(true);
    expect([...locs].some((u) => u.includes('/packages/'))).toBe(true);
    expect([...locs].some((u) => u.includes('/nile-cruises/'))).toBe(true);
    expect([...locs].some((u) => u.includes('/experiences/'))).toBe(true);
    expect([...locs].some((u) => u.includes('/journal/'))).toBe(true);
    expect([...locs].some((u) => u.endsWith('/reviews'))).toBe(true);
    expect([...locs].some((u) => u.endsWith('/travel-tips'))).toBe(true);
  });

  it('validates public website robots.txt and admin noindex + Disallow: / defenses', () => {
    const webRobots = fs.readFileSync(path.join(webRoot, 'public', 'robots.txt'), 'utf8');
    expect(webRobots).toContain('User-agent: *');
    expect(webRobots).toContain('Allow: /');
    expect(webRobots).toContain('Sitemap: https://vibesofegypt.com/sitemap.xml');

    const adminRobots = fs.readFileSync(path.join(adminRoot, 'public', 'robots.txt'), 'utf8');
    expect(adminRobots).toContain('User-agent: *');
    expect(adminRobots).toContain('Disallow: /');

    const adminHtml = fs.readFileSync(path.join(adminRoot, 'index.html'), 'utf8');
    expect(adminHtml).toContain('<meta name="robots" content="noindex, nofollow" />');
  });
});

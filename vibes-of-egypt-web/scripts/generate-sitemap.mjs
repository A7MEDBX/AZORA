#!/usr/bin/env node
/**
 * Generates a standards-compliant multilingual XML sitemap (public/sitemap.xml)
 * with full bidirectional xhtml:link hreflang + x-default annotations for all
 * canonical, indexable Vibes of Egypt routes.
 *
 * Usage:
 *   node scripts/generate-sitemap.mjs          # Deterministic local catalog sources
 *   node scripts/generate-sitemap.mjs --live   # Sync slugs from read-only public API
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(webRoot, '..');

const SITE_URL = (process.env.VITE_SITE_URL || process.env.SITE_URL || 'https://vibesofegypt.com')
  .trim()
  .replace(/\/+$/, '');
const LANGUAGES = ['en', 'ar', 'de', 'fr', 'es', 'ja', 'ru'];
const DEFAULT_LANG = 'en';
const TODAY_ISO = new Date().toISOString().slice(0, 10);

const STATIC_ROUTES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/destinations', changefreq: 'weekly', priority: '0.9' },
  { path: '/tours', changefreq: 'weekly', priority: '0.9' },
  { path: '/packages', changefreq: 'weekly', priority: '0.9' },
  { path: '/nile-cruises', changefreq: 'weekly', priority: '0.9' },
  { path: '/experiences', changefreq: 'weekly', priority: '0.8' },
  { path: '/plan-your-trip', changefreq: 'weekly', priority: '0.9' },
  { path: '/special-offers', changefreq: 'weekly', priority: '0.8' },
  { path: '/journal', changefreq: 'weekly', priority: '0.8' },
  { path: '/travel-tips', changefreq: 'weekly', priority: '0.8' },
  { path: '/reviews', changefreq: 'weekly', priority: '0.8' },
  { path: '/filter', changefreq: 'weekly', priority: '0.7' },
  { path: '/about', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms-and-conditions', changefreq: 'yearly', priority: '0.3' },
  { path: '/cancellation-policy', changefreq: 'yearly', priority: '0.3' },
];

// Explicit exclusion list: never emit utility/search/admin/auth/parameterized routes
const EXCLUDED_PATTERNS = [
  /^\/search(\/|$)/i,
  /^\/admin(\/|$)/i,
  /^\/login(\/|$)/i,
  /\?/,
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildLocalizedUrl(basePath, lang) {
  const clean = basePath === '/' ? '/' : `/${basePath.replace(/^\/+|\/+$/g, '')}`;
  if (lang === DEFAULT_LANG) {
    return clean === '/' ? `${SITE_URL}/` : `${SITE_URL}${clean}`;
  }
  return clean === '/' ? `${SITE_URL}/${lang}` : `${SITE_URL}/${lang}${clean}`;
}

function readLocalSlugs() {
  const slugs = {
    destinations: new Set(),
    tours: new Set(),
    packages: new Set(),
    cruises: new Set(),
    experiences: new Set(),
    journal: new Set(),
  };

  const curatedPath = path.join(repoRoot, 'vibes-of-egypt-api', 'data', 'curated-catalog.json');
  if (fs.existsSync(curatedPath)) {
    const curated = JSON.parse(fs.readFileSync(curatedPath, 'utf8'));
    for (const d of curated.destinations || []) if (d.slug || d.id) slugs.destinations.add(d.slug || d.id);
    for (const t of curated.tours || []) if (t.slug || t.id) slugs.tours.add(t.slug || t.id);
    for (const p of curated.packages || []) if (p.slug || p.id) slugs.packages.add(p.slug || p.id);
    for (const c of curated.cruises || []) if (c.slug || c.id) slugs.cruises.add(c.slug || c.id);
    for (const e of curated.experiences || []) if (e.slug || e.id) slugs.experiences.add(e.slug || e.id);
    for (const j of curated.journalArticles || []) if (j.slug || j.id) slugs.journal.add(j.slug || j.id);
  }

  const webCatalogPath = path.join(webRoot, 'src', 'data', 'catalog.json');
  if (fs.existsSync(webCatalogPath)) {
    const cat = JSON.parse(fs.readFileSync(webCatalogPath, 'utf8'));
    for (const d of cat.destinations || []) if (d.slug || d.id) slugs.destinations.add(d.slug || d.id);
    for (const t of cat.tours || []) if (t.slug || t.id) slugs.tours.add(t.slug || t.id);
    for (const p of cat.packages || []) if (p.slug || p.id) slugs.packages.add(p.slug || p.id);
    for (const c of cat.cruises || []) if (c.slug || c.id) slugs.cruises.add(c.slug || c.id);
    for (const e of cat.experiences || []) if (e.slug || e.id) slugs.experiences.add(e.slug || e.id);
  }

  const webJournalPath = path.join(webRoot, 'src', 'data', 'journal.ts');
  if (fs.existsSync(webJournalPath)) {
    const txt = fs.readFileSync(webJournalPath, 'utf8');
    for (const match of txt.matchAll(/slug:\s*'([^']+)'/g)) {
      slugs.journal.add(match[1]);
    }
  }

  return slugs;
}

async function fetchLiveSlugs(apiBase) {
  const endpoints = [
    ['destinations', 'destinations'],
    ['tours', 'tours'],
    ['packages', 'packages'],
    ['cruises', 'cruises'],
    ['experiences', 'experiences'],
    ['journal', 'journal'],
  ];
  const live = {
    destinations: new Set(),
    tours: new Set(),
    packages: new Set(),
    cruises: new Set(),
    experiences: new Set(),
    journal: new Set(),
  };

  for (const [key, ep] of endpoints) {
    const res = await fetch(`${apiBase}/${ep}?lang=en`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Live API ${ep} returned HTTP ${res.status}`);
    }
    const json = await res.json();
    const list = Array.isArray(json.data) ? json.data : [];
    for (const item of list) {
      const slug = item.slug || item.id;
      if (slug && typeof slug === 'string' && /^[a-z0-9-]+$/i.test(slug)) {
        live[key].add(slug);
      }
    }
  }
  return live;
}

function buildUrlEntryXml(basePath, lang, changefreq, priority, lastmod) {
  const loc = buildLocalizedUrl(basePath, lang);
  const alternates = LANGUAGES.map(
    (code) =>
      `    <xhtml:link rel="alternate" hreflang="${code}" href="${escapeXml(
        buildLocalizedUrl(basePath, code)
      )}" />`
  );
  alternates.push(
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(
      buildLocalizedUrl(basePath, DEFAULT_LANG)
    )}" />`
  );

  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    `    <lastmod>${lastmod}</lastmod>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    ...alternates,
    '  </url>',
  ].join('\n');
}

async function main() {
  const useLive = process.argv.includes('--live');
  const apiBase = (
    process.env.VITE_API_BASE_URL || 'https://vibesofegypt-api.vercel.app/api'
  ).replace(/\/+$/, '');

  let slugs = readLocalSlugs();
  if (useLive) {
    console.log(`Fetching live public catalog slugs from ${apiBase}...`);
    slugs = await fetchLiveSlugs(apiBase);
  }

  const routeMap = new Map();
  const addRoute = (routePath, changefreq, priority) => {
    const clean = routePath === '/' ? '/' : `/${routePath.replace(/^\/+|\/+$/g, '')}`;
    if (EXCLUDED_PATTERNS.some((re) => re.test(clean))) return;
    if (!routeMap.has(clean)) {
      routeMap.set(clean, { path: clean, changefreq, priority });
    }
  };

  for (const r of STATIC_ROUTES) {
    addRoute(r.path, r.changefreq, r.priority);
  }
  for (const s of [...slugs.destinations].sort()) addRoute(`/destinations/${s}`, 'weekly', '0.8');
  for (const s of [...slugs.tours].sort()) addRoute(`/tours/${s}`, 'weekly', '0.8');
  for (const s of [...slugs.packages].sort()) addRoute(`/packages/${s}`, 'weekly', '0.8');
  for (const s of [...slugs.cruises].sort()) addRoute(`/nile-cruises/${s}`, 'weekly', '0.8');
  for (const s of [...slugs.experiences].sort()) addRoute(`/experiences/${s}`, 'weekly', '0.8');
  for (const s of [...slugs.journal].sort()) addRoute(`/journal/${s}`, 'monthly', '0.7');

  const baseRoutes = [...routeMap.values()];
  const urlBlocks = [];
  for (const route of baseRoutes) {
    for (const lang of LANGUAGES) {
      urlBlocks.push(
        buildUrlEntryXml(route.path, lang, route.changefreq, route.priority, TODAY_ISO)
      );
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urlBlocks,
    '</urlset>',
    '',
  ].join('\n');

  const outPath = path.join(webRoot, 'public', 'sitemap.xml');
  fs.writeFileSync(outPath, xml, 'utf8');
  console.log(
    `Generated ${outPath}: ${baseRoutes.length} canonical routes x ${LANGUAGES.length} locales = ${urlBlocks.length} <url> entries (${(
      Buffer.byteLength(xml, 'utf8') / 1024
    ).toFixed(1)} KB)`
  );
  console.log(
    `Catalog counts: destinations=${slugs.destinations.size}, tours=${slugs.tours.size}, packages=${slugs.packages.size}, cruises=${slugs.cruises.size}, experiences=${slugs.experiences.size}, journal=${slugs.journal.size}`
  );
}

main().catch((err) => {
  console.error('Sitemap generation failed:', err);
  process.exit(1);
});

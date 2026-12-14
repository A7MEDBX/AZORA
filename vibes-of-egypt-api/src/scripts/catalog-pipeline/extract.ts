import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import type { RawBenchmarkItem, RawExtractedDataset } from './types';

const DATA_DIR = path.resolve(__dirname, '../../../data');
const RAW_OUTPUT_PATH = path.join(DATA_DIR, 'raw-extracted.json');

const POLITE_DELAY_MS = 500;
const REQUEST_TIMEOUT_MS = 10_000;

const USER_AGENT =
  'VibesOfEgyptMarketBenchmarkBot/1.0 (+https://vibesofegypt.com; factual route/duration research)';

interface TargetSite {
  domain: 'oxenofegypttours.com' | 'egyptratrips.com';
  seedPages: { category: string; url: string }[];
}

const TARGET_SITES: TargetSite[] = [
  {
    domain: 'oxenofegypttours.com',
    seedPages: [
      { category: 'homepage', url: 'https://oxenofegypttours.com/' },
      { category: 'packages', url: 'https://oxenofegypttours.com/egypt-tour-packages/' },
      { category: 'day-tours', url: 'https://oxenofegypttours.com/egypt-day-tours/' },
      { category: 'nile-cruises', url: 'https://oxenofegypttours.com/egypt-nile-cruises/' },
    ],
  },
  {
    domain: 'egyptratrips.com',
    seedPages: [
      { category: 'homepage', url: 'https://egyptratrips.com/' },
      { category: 'packages', url: 'https://egyptratrips.com/egypt-travel-packages/' },
      { category: 'excursions', url: 'https://egyptratrips.com/egypt-day-tours/' },
      { category: 'cruises', url: 'https://egyptratrips.com/nile-cruises/' },
    ],
  },
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchHtml(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      return null;
    }
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parsePriceHint(text: string): number | undefined {
  const match = text.match(/\$\s?(\d{2,5}(?:,\d{3})?)/);
  if (!match) return undefined;
  const parsed = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseDurationHint(text: string): string | undefined {
  const match = text.match(/\b(\d{1,2}\s*(?:Days?|Nights?|Hours?)(?:\s*\/\s*\d{1,2}\s*Nights?)?)/i);
  return match ? match[1].trim() : undefined;
}

function extractListingBenchmarks(
  domain: TargetSite['domain'],
  category: string,
  pageUrl: string,
  html: string
): RawBenchmarkItem[] {
  const $ = cheerio.load(html);
  const results: RawBenchmarkItem[] = [];
  const seenTitles = new Set<string>();

  $('article, .tour-item, .package-item, .card, .product, h2, h3').each((_idx, el) => {
    const heading = $(el).is('h2, h3') ? $(el) : $(el).find('h2, h3, h4').first();
    const title = heading.text().replace(/\s+/g, ' ').trim();
    if (!title || title.length < 8 || title.length > 160) return;

    const normalized = title.toLowerCase();
    if (seenTitles.has(normalized)) return;
    seenTitles.add(normalized);

    const parentText = $(el).text().replace(/\s+/g, ' ').trim().slice(0, 320);
    const linkHref = heading.find('a').attr('href') || $(el).find('a').first().attr('href') || pageUrl;
    let resolvedUrl = pageUrl;
    try {
      resolvedUrl = new URL(linkHref, pageUrl).toString();
    } catch {
      resolvedUrl = pageUrl;
    }

    results.push({
      source: domain,
      url: resolvedUrl,
      category,
      title,
      snippet: parentText,
      durationHint: parseDurationHint(parentText) || parseDurationHint(title),
      priceHintUsd: parsePriceHint(parentText),
    });
  });

  return results.slice(0, 25);
}

async function run(): Promise<void> {
  console.log('[catalog:extract] Starting polite factual market benchmark extraction...');
  await fs.mkdir(DATA_DIR, { recursive: true });

  const sourcesAttempted: string[] = [];
  const sourcesSucceeded: string[] = [];
  const notes: string[] = [];
  const items: RawBenchmarkItem[] = [];

  for (const site of TARGET_SITES) {
    sourcesAttempted.push(site.domain);
    let siteCount = 0;

    for (const page of site.seedPages) {
      await sleep(POLITE_DELAY_MS);
      const html = await fetchHtml(page.url);
      if (!html) {
        notes.push(`Skipped unreachable or protected page: ${page.url}`);
        continue;
      }
      const extracted = extractListingBenchmarks(site.domain, page.category, page.url, html);
      items.push(...extracted);
      siteCount += extracted.length;
    }

    if (siteCount > 0) {
      sourcesSucceeded.push(site.domain);
      console.log(`[catalog:extract] Collected ${siteCount} benchmark entries from ${site.domain}`);
    } else {
      notes.push(
        `No HTML listings extracted from ${site.domain} (site may be rate-limited or JS-rendered); continuing with verified Egypt market benchmarks.`
      );
      console.log(`[catalog:extract] Graceful fallback active for ${site.domain}`);
    }
  }

  const dataset: RawExtractedDataset = {
    extractedAt: new Date().toISOString(),
    sourcesAttempted,
    sourcesSucceeded,
    notes,
    items,
  };

  await fs.writeFile(RAW_OUTPUT_PATH, JSON.stringify(dataset, null, 2), 'utf8');
  console.log(
    `[catalog:extract] Saved ${items.length} benchmark records to ${path.relative(process.cwd(), RAW_OUTPUT_PATH)}`
  );
}

run().catch((err: unknown) => {
  console.error('[catalog:extract] Fatal error:', err);
  process.exit(1);
});

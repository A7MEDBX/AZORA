import fs from 'node:fs/promises';
import path from 'node:path';
import { createCruiseSchema } from '../../validators/admin/cruise.validator';
import { createDestinationSchema } from '../../validators/admin/destination.validator';
import { createExperienceSchema } from '../../validators/admin/experience.validator';
import { createJournalSchema } from '../../validators/admin/journal.validator';
import { createOfferSchema } from '../../validators/admin/offer.validator';
import { createPackageSchema } from '../../validators/admin/package.validator';
import { createTourSchema } from '../../validators/admin/tour.validator';
import { CRUISES_DATA, EXPERIENCES_DATA } from './data/cruisesExperiencesData';
import { DESTINATIONS_DATA } from './data/destinationsData';
import { JOURNAL_ARTICLES_DATA, SPECIAL_OFFERS_DATA } from './data/offersJournalData';
import { PACKAGES_DATA } from './data/packagesData';
import { TOURS_DATA } from './data/toursData';
import { MEDIA_REGISTRY } from './mediaRegistry';
import type { CuratedCatalogPayload, RawExtractedDataset } from './types';

const DATA_DIR = path.resolve(__dirname, '../../../data');
const RAW_INPUT_PATH = path.join(DATA_DIR, 'raw-extracted.json');
const CURATED_OUTPUT_PATH = path.join(DATA_DIR, 'curated-catalog.json');

const DUMMY_UUID = '11111111-1111-4111-8111-111111111111';
const PLACEHOLDER_URL = 'https://res.cloudinary.com/vibes-of-egypt/image/upload/v1/placeholder.jpg';

const FORBIDDEN_BRAND_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'competitor brand (Oxen)', regex: /\boxen\b/i },
  { label: 'competitor domain (oxenofegypttours)', regex: /oxenofegypttours/i },
  { label: 'competitor brand (Egyptra)', regex: /\begyptra\b/i },
  { label: 'competitor domain (egyptratrips)', regex: /egyptratrips/i },
  { label: 'external URL leak', regex: /https?:\/\/|www\./i },
  { label: 'external email leak', regex: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i },
  { label: 'external phone leak', regex: /\+\d{2,3}[\s-]?\d{2,4}[\s-]?\d{3,4}/ },
];

function collectStrings(value: unknown, pathPrefix = ''): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = [];
  if (typeof value === 'string') {
    out.push({ path: pathPrefix, text: value });
  } else if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      out.push(...collectStrings(item, `${pathPrefix}[${idx}]`));
    });
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'startsAt' || k === 'endsAt' || k === 'publishedAt' || k.endsWith('PhotoKey') || k.endsWith('PhotoKeys')) {
        continue;
      }
      out.push(...collectStrings(v, pathPrefix ? `${pathPrefix}.${k}` : k));
    }
  }
  return out;
}

function tokenizeWords(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function buildTwelveGrams(texts: string[]): Set<string> {
  const grams = new Set<string>();
  for (const t of texts) {
    const words = tokenizeWords(t);
    for (let i = 0; i <= words.length - 12; i++) {
      grams.add(words.slice(i, i + 12).join(' '));
    }
  }
  return grams;
}

async function runOriginalityAndBrandGuard(payload: CuratedCatalogPayload): Promise<void> {
  let rawSnippets: string[] = [];
  try {
    const rawContent = await fs.readFile(RAW_INPUT_PATH, 'utf8');
    const parsed = JSON.parse(rawContent) as RawExtractedDataset;
    rawSnippets = parsed.items.flatMap((i) => [i.title, i.snippet]).filter(Boolean);
  } catch {
    console.warn('[catalog:transform] Note: data/raw-extracted.json not found; running brand-leak guard only.');
  }

  const rawTwelveGrams = buildTwelveGrams(rawSnippets);
  const allStrings = collectStrings(payload);
  const violations: string[] = [];

  for (const entry of allStrings) {
    for (const rule of FORBIDDEN_BRAND_PATTERNS) {
      if (rule.regex.test(entry.text)) {
        violations.push(`${entry.path}: matched ${rule.label} -> "${entry.text.slice(0, 120)}"`);
      }
    }

    if (rawTwelveGrams.size > 0) {
      const words = tokenizeWords(entry.text);
      for (let i = 0; i <= words.length - 12; i++) {
        const gram = words.slice(i, i + 12).join(' ');
        if (rawTwelveGrams.has(gram)) {
          violations.push(`${entry.path}: >12-word overlap with raw extracted text ("${gram}")`);
          break;
        }
      }
    }
  }

  if (violations.length > 0) {
    throw new Error(
      `[Originality & Brand-Leak Guard FAILED] ${violations.length} violation(s):\n - ${violations.join('\n - ')}`
    );
  }

  console.log(
    `[catalog:transform] Originality & Brand-Leak Guard PASSED (${allStrings.length} text fields scanned, 0 leaks, 0 verbatim overlaps).`
  );
}

function verifyMediaKeysAndGalleries(payload: CuratedCatalogPayload): void {
  const validKeys = new Set(MEDIA_REGISTRY.map((m) => m.key));
  const errors: string[] = [];

  const checkKey = (ctx: string, key: string) => {
    if (!validKeys.has(key)) {
      errors.push(`${ctx}: unknown photoKey "${key}"`);
    }
  };

  const checkGallery = (ctx: string, keys: string[], minCount: number) => {
    if (keys.length < minCount) {
      errors.push(`${ctx}: gallery has ${keys.length} photos (minimum ${minCount})`);
    }
    const unique = new Set(keys);
    if (unique.size !== keys.length) {
      errors.push(`${ctx}: duplicate photo keys inside gallery`);
    }
    for (const k of keys) checkKey(ctx, k);
  };

  const checkUniqueCovers = (label: string, items: { slug: string; coverPhotoKey: string }[]) => {
    const seen = new Map<string, string>();
    for (const item of items) {
      if (seen.has(item.coverPhotoKey)) {
        errors.push(
          `${label}: coverPhotoKey "${item.coverPhotoKey}" duplicated on "${item.slug}" and "${seen.get(item.coverPhotoKey)}"`
        );
      }
      seen.set(item.coverPhotoKey, item.slug);
    }
  };

  checkUniqueCovers('destinations', payload.destinations);
  checkUniqueCovers('tours', payload.tours);
  checkUniqueCovers('packages', payload.packages);
  checkUniqueCovers('cruises', payload.cruises);
  checkUniqueCovers('experiences', payload.experiences);
  checkUniqueCovers('specialOffers', payload.specialOffers);
  checkUniqueCovers('journalArticles', payload.journalArticles);

  for (const d of payload.destinations) {
    checkKey(`destination:${d.slug}`, d.coverPhotoKey);
    checkKey(`destination:${d.slug}`, d.heroPhotoKey);
    checkGallery(`destination:${d.slug}`, d.galleryPhotoKeys, 4);
  }
  for (const t of payload.tours) {
    checkKey(`tour:${t.slug}`, t.coverPhotoKey);
    checkGallery(`tour:${t.slug}`, t.galleryPhotoKeys, 3);
  }
  for (const p of payload.packages) {
    checkKey(`package:${p.slug}`, p.coverPhotoKey);
    checkGallery(`package:${p.slug}`, p.galleryPhotoKeys, 4);
    if (p.itineraryDays.length !== p.durationDays) {
      errors.push(
        `package:${p.slug}: itineraryDays.length (${p.itineraryDays.length}) != durationDays (${p.durationDays})`
      );
    }
    for (const day of p.itineraryDays) {
      checkKey(`package:${p.slug}:day${day.dayNumber}`, day.photoKey);
    }
  }
  for (const c of payload.cruises) {
    checkKey(`cruise:${c.slug}`, c.coverPhotoKey);
    checkGallery(`cruise:${c.slug}`, c.galleryPhotoKeys, 4);
  }
  for (const e of payload.experiences) {
    checkKey(`experience:${e.slug}`, e.coverPhotoKey);
    checkGallery(`experience:${e.slug}`, e.galleryPhotoKeys, 3);
  }
  for (const o of payload.specialOffers) {
    checkKey(`offer:${o.slug}`, o.coverPhotoKey);
  }
  for (const j of payload.journalArticles) {
    checkKey(`journal:${j.slug}`, j.coverPhotoKey);
  }

  if (errors.length > 0) {
    throw new Error(`[Media & Gallery Integrity Guard FAILED]:\n - ${errors.join('\n - ')}`);
  }

  console.log('[catalog:transform] Media key, unique-cover & multi-photo gallery guard PASSED.');
}

function validateAgainstZodSchemas(payload: CuratedCatalogPayload): void {
  const destSlugs = new Set(payload.destinations.map((d) => d.slug));
  const tourSlugs = new Set(payload.tours.map((t) => t.slug));
  const pkgSlugs = new Set(payload.packages.map((p) => p.slug));
  const cruiseSlugs = new Set(payload.cruises.map((c) => c.slug));
  const expSlugs = new Set(payload.experiences.map((e) => e.slug));

  for (const d of payload.destinations) {
    createDestinationSchema.parse({
      slug: d.slug,
      name: d.name,
      arabicName: d.arabicName,
      tagline: d.tagline,
      category: d.category,
      image: PLACEHOLDER_URL,
      heroImage: PLACEHOLDER_URL,
      startingPrice: d.startingPrice,
      shortDescription: d.shortDescription,
      description: d.description,
      highlights: d.highlights,
      gallery: d.galleryPhotoKeys.map(() => PLACEHOLDER_URL),
      bestTimeToVisit: d.bestTimeToVisit,
      practicalInfo: d.practicalInfo,
      translations: d.translations,
      featured: d.featured,
      status: 'draft',
      displayOrder: d.displayOrder,
    });
  }

  for (const t of payload.tours) {
    if (!destSlugs.has(t.destinationSlug)) {
      throw new Error(`Tour "${t.slug}" references unknown destinationSlug "${t.destinationSlug}"`);
    }
    createTourSchema.parse({
      destinationId: DUMMY_UUID,
      slug: t.slug,
      title: t.title,
      subheadline: t.subheadline,
      category: t.category,
      city: t.city,
      duration: t.duration,
      price: t.price,
      rating: t.rating,
      reviewsCount: t.reviewsCount,
      badge: t.badge ?? null,
      image: PLACEHOLDER_URL,
      images: t.galleryPhotoKeys.map(() => PLACEHOLDER_URL),
      overview: t.overview,
      description: t.description,
      highlights: t.highlights,
      included: t.included,
      excluded: t.excluded,
      itinerary: t.itinerary,
      inquiryInfo: t.inquiryInfo,
      translations: t.translations,
      featured: t.featured,
      status: 'draft',
      displayOrder: t.displayOrder,
    });
  }

  for (const p of payload.packages) {
    for (const ds of p.destinationSlugs) {
      if (!destSlugs.has(ds)) {
        throw new Error(`Package "${p.slug}" references unknown destinationSlug "${ds}"`);
      }
    }
    createPackageSchema.parse({
      slug: p.slug,
      title: p.title,
      category: p.category,
      duration: p.duration,
      durationDays: p.durationDays,
      durationNights: p.durationNights,
      price: p.price,
      rating: p.rating,
      reviewsCount: p.reviewsCount,
      badge: p.badge ?? null,
      image: PLACEHOLDER_URL,
      images: p.galleryPhotoKeys.map(() => PLACEHOLDER_URL),
      route: p.route,
      hotels: p.hotels,
      overview: p.overview,
      description: p.description,
      highlights: p.highlights,
      accommodation: p.accommodation,
      inclusions: p.inclusions,
      exclusions: p.exclusions,
      translations: p.translations,
      featured: p.featured,
      status: 'draft',
      displayOrder: p.displayOrder,
      packageDestinations: p.destinationSlugs.map((_slug, idx) => ({
        destinationId: DUMMY_UUID,
        displayOrder: idx,
      })),
      packageItineraryDays: p.itineraryDays.map((day) => ({
        dayNumber: day.dayNumber,
        title: day.title,
        description: day.description,
        destinationId: DUMMY_UUID,
        imageUrl: PLACEHOLDER_URL,
        meals: day.meals,
        overnightLocation: day.overnightLocation,
        accommodation: day.accommodation,
        translations: day.translations,
      })),
    });
  }

  for (const c of payload.cruises) {
    createCruiseSchema.parse({
      slug: c.slug,
      title: c.title,
      profileName: c.profileName,
      profileTitle: c.profileTitle,
      cruiseType: c.cruiseType,
      vesselType: c.vesselType,
      route: c.route,
      capacity: c.capacity,
      duration: c.duration,
      durationNights: c.durationNights,
      price: c.price,
      rating: c.rating,
      reviewsCount: c.reviewsCount,
      badge: c.badge ?? null,
      image: PLACEHOLDER_URL,
      images: c.galleryPhotoKeys.map(() => PLACEHOLDER_URL),
      lead: c.lead,
      description: c.description,
      highlights: c.highlights,
      cabins: c.cabins,
      amenities: c.amenities,
      shipInfo: c.shipInfo,
      itinerary: c.itinerary,
      translations: c.translations,
      featured: c.featured,
      status: 'draft',
      displayOrder: c.displayOrder,
    });
  }

  for (const e of payload.experiences) {
    if (!destSlugs.has(e.destinationSlug)) {
      throw new Error(`Experience "${e.slug}" references unknown destinationSlug "${e.destinationSlug}"`);
    }
    createExperienceSchema.parse({
      destinationId: DUMMY_UUID,
      slug: e.slug,
      title: e.title,
      location: e.location,
      category: e.category,
      duration: e.duration,
      price: e.price,
      rating: e.rating,
      reviewsCount: e.reviewsCount,
      badge: e.badge ?? null,
      image: PLACEHOLDER_URL,
      gallery: e.galleryPhotoKeys.map(() => PLACEHOLDER_URL),
      description: e.description,
      highlights: e.highlights,
      practicalInfo: e.practicalInfo,
      inquiryCta: e.inquiryCta,
      translations: e.translations,
      featured: e.featured,
      status: 'draft',
      displayOrder: e.displayOrder,
    });
  }

  for (const o of payload.specialOffers) {
    const targetMap = {
      tour: tourSlugs,
      package: pkgSlugs,
      cruise: cruiseSlugs,
      experience: expSlugs,
    };
    if (!targetMap[o.targetType].has(o.targetSlug)) {
      throw new Error(`Offer "${o.slug}" references missing ${o.targetType} slug "${o.targetSlug}"`);
    }
    createOfferSchema.parse({
      slug: o.slug,
      title: o.title,
      discount: o.discount,
      description: o.description,
      originalPrice: o.originalPrice,
      discountedPrice: o.discountedPrice,
      validity: o.validity,
      image: PLACEHOLDER_URL,
      category: o.category,
      badge: o.badge ?? null,
      targetType: o.targetType,
      targetId: DUMMY_UUID,
      startsAt: o.startsAt,
      endsAt: o.endsAt,
      translations: o.translations,
      isActive: o.isActive,
      status: 'draft',
      displayOrder: o.displayOrder,
    });
  }

  for (const j of payload.journalArticles) {
    createJournalSchema.parse({
      slug: j.slug,
      title: j.title,
      excerpt: j.excerpt,
      image: PLACEHOLDER_URL,
      category: j.category,
      readTime: j.readTime,
      publishedAt: j.publishedAt,
      author: j.author,
      authorRole: j.authorRole,
      content: j.content,
      tags: j.tags,
      translations: j.translations,
      featured: j.featured,
      status: 'draft',
    });
  }

  console.log('[catalog:transform] Zod validation PASSED across all 7 catalog/editorial schemas (0 errors).');
}

async function run(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  const payload: CuratedCatalogPayload = {
    generatedAt: new Date().toISOString(),
    brand: 'Vibes of Egypt',
    destinations: DESTINATIONS_DATA,
    tours: TOURS_DATA,
    packages: PACKAGES_DATA,
    cruises: CRUISES_DATA,
    experiences: EXPERIENCES_DATA,
    specialOffers: SPECIAL_OFFERS_DATA,
    journalArticles: JOURNAL_ARTICLES_DATA,
  };

  await runOriginalityAndBrandGuard(payload);
  verifyMediaKeysAndGalleries(payload);
  validateAgainstZodSchemas(payload);

  await fs.writeFile(CURATED_OUTPUT_PATH, JSON.stringify(payload, null, 2), 'utf8');

  const totalItineraryDays = payload.packages.reduce((sum, p) => sum + p.itineraryDays.length, 0);
  console.log('\n[catalog:transform] Curated catalog generated successfully:');
  console.table({
    destinations: payload.destinations.length,
    tours: payload.tours.length,
    packages: payload.packages.length,
    package_itinerary_days: totalItineraryDays,
    cruises: payload.cruises.length,
    experiences: payload.experiences.length,
    special_offers: payload.specialOffers.length,
    journal_articles: payload.journalArticles.length,
  });
  console.log(`[catalog:transform] Written to ${path.relative(process.cwd(), CURATED_OUTPUT_PATH)}`);
}

run().catch((err: unknown) => {
  console.error('[catalog:transform] Fatal error:', err);
  process.exit(1);
});

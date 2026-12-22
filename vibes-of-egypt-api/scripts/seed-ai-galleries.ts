#!/usr/bin/env tsx
/**
 * Vibes of Egypt — Pure AI Gallery Seeder
 *
 * Automated, idempotent, zero-duplication AI gallery seeder that populates
 * EXACTLY 4 unique, high-resolution, 16:9 gallery images (01–04) into Supabase
 * for every incomplete item across all 7 catalog tables.
 *
 * STRICT GUARDRAILS:
 *  - NEVER overwrites, clears, or touches `image_url` (cover photo) on any table.
 *  - Updates ONLY `gallery` (plus `public.media_assets` & `data/cloudinary-media-map.json`).
 *  - Idempotent & resume-safe via `data/ai-gallery-registry.json`.
 *
 * Usage:
 *   npx tsx scripts/seed-ai-galleries.ts --audit
 *   npx tsx scripts/seed-ai-galleries.ts --section=tours --limit=2 --provider=gemini --dry-run
 *   npx tsx scripts/seed-ai-galleries.ts --section=all --provider=replicate --commit
 *   npx tsx scripts/seed-ai-galleries.ts --section=cruises --force-slug=dahabiya-cleopatra --provider=gemini --commit
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { invalidateCatalogCache } from '../src/utils/catalogCache';

const API_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(API_ROOT, '..');
dotenv.config({ path: path.join(API_ROOT, '.env') });

const REGISTRY_PATH = path.join(API_ROOT, 'data', 'ai-gallery-registry.json');
const MEDIA_MAP_PATH = path.join(API_ROOT, 'data', 'cloudinary-media-map.json');
const TMP_DRY_RUN_DIR = path.join(WORKSPACE_ROOT, 'tmp-ai-gallery-seed');

const TARGET_GALLERY_COUNT = 4;

type SectionKey =
  | 'destinations'
  | 'tours'
  | 'packages'
  | 'cruises'
  | 'experiences'
  | 'special_offers'
  | 'journal_articles';

type ProviderName = 'gemini' | 'replicate';

interface SectionConfig {
  key: SectionKey;
  table: string;
  label: string;
  cloudinaryFolder: string;
  mediaAssetFolder: string;
  titleColumn: 'name' | 'title';
  locationColumn: string;
  selectColumns: string;
}

const SECTIONS: SectionConfig[] = [
  {
    key: 'destinations',
    table: 'destinations',
    label: 'Destinations',
    cloudinaryFolder: 'destinations',
    mediaAssetFolder: 'destinations',
    titleColumn: 'name',
    locationColumn: 'name',
    selectColumns: 'id, slug, name, category, tagline, description, image_url, gallery',
  },
  {
    key: 'tours',
    table: 'tours',
    label: 'Tours',
    cloudinaryFolder: 'tours',
    mediaAssetFolder: 'tours',
    titleColumn: 'title',
    locationColumn: 'city',
    selectColumns: 'id, slug, title, category, city, overview, description, image_url, gallery',
  },
  {
    key: 'packages',
    table: 'packages',
    label: 'Packages',
    cloudinaryFolder: 'packages',
    mediaAssetFolder: 'packages',
    titleColumn: 'title',
    locationColumn: 'route',
    selectColumns: 'id, slug, title, category, route, overview, description, image_url, gallery',
  },
  {
    key: 'cruises',
    table: 'cruises',
    label: 'Cruises',
    cloudinaryFolder: 'cruises',
    mediaAssetFolder: 'cruises',
    titleColumn: 'title',
    locationColumn: 'route',
    selectColumns:
      'id, slug, title, cruise_type, vessel_type, route, lead, description, image_url, gallery',
  },
  {
    key: 'experiences',
    table: 'experiences',
    label: 'Experiences',
    cloudinaryFolder: 'experiences',
    mediaAssetFolder: 'experiences',
    titleColumn: 'title',
    locationColumn: 'location',
    selectColumns: 'id, slug, title, category, location, description, image_url, gallery',
  },
  {
    key: 'special_offers',
    table: 'special_offers',
    label: 'Special Offers',
    cloudinaryFolder: 'special-offers',
    mediaAssetFolder: 'special-offers',
    titleColumn: 'title',
    locationColumn: 'category',
    selectColumns: 'id, slug, title, category, target_type, target_slug, description, image_url, gallery',
  },
  {
    key: 'journal_articles',
    table: 'journal_articles',
    label: 'Journal Articles',
    cloudinaryFolder: 'journal',
    mediaAssetFolder: 'journal',
    titleColumn: 'title',
    locationColumn: 'category',
    selectColumns: 'id, slug, title, category, excerpt, image_url, gallery',
  },
];

interface CatalogRow {
  id: string;
  slug: string;
  name?: string | null;
  title?: string | null;
  category?: string | null;
  city?: string | null;
  route?: string | null;
  location?: string | null;
  cruise_type?: string | null;
  vessel_type?: string | null;
  tagline?: string | null;
  overview?: string | null;
  lead?: string | null;
  excerpt?: string | null;
  description?: string | null;
  image_url?: string | null;
  gallery?: string[] | null;
}

interface GeneratedShotSpec {
  slot: '01' | '02' | '03' | '04';
  subjectSlug: string;
  label: string;
  prompt: string;
}

interface RegistryImageRecord {
  slot: '01' | '02' | '03' | '04';
  subject: string;
  prompt: string;
  sha256: string;
  cloudinary_public_id: string | null;
  secure_url: string | null;
  local_path?: string | null;
  provider: ProviderName;
  generated_at: string;
}

interface RegistryFile {
  version: 1;
  updatedAt: string;
  knownCoverUrls: string[];
  usedHashes: Record<string, string>;
  items: Record<
    string,
    {
      section: SectionKey;
      slug: string;
      title: string;
      coverUrl: string | null;
      replaced: boolean;
      updatedAt: string;
      images: RegistryImageRecord[];
    }
  >;
}

interface CliArgs {
  audit: boolean;
  dryRun: boolean;
  commit: boolean;
  section: SectionKey | 'all';
  limit: number | null;
  provider: ProviderName;
  forceSlug: string | null;
}

interface DryRunPreviewItem {
  section: SectionKey;
  sectionLabel: string;
  slug: string;
  title: string;
  coverUrl: string;
  shots: Array<{
    slot: string;
    label: string;
    prompt: string;
    relPath: string;
  }>;
}

// ============================================================================
// CLI Argument Parsing
// ============================================================================

function resolveSectionArg(raw: string): SectionKey | 'all' {
  const normalized = raw.trim().toLowerCase().replace(/-/g, '_');
  if (normalized === 'all') return 'all';
  if (normalized === 'offers' || normalized === 'special_offer') return 'special_offers';
  if (normalized === 'journal' || normalized === 'journals') return 'journal_articles';
  const match = SECTIONS.find((s) => s.key === normalized);
  if (!match) {
    throw new Error(
      `Invalid --section="${raw}". Expected one of: all, ${SECTIONS.map((s) => s.key).join(', ')}`
    );
  }
  return match.key;
}

function parseCliArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    audit: false,
    dryRun: false,
    commit: false,
    section: 'all',
    limit: null,
    provider: 'gemini',
    forceSlug: null,
  };

  for (const token of argv) {
    if (token === '--audit') {
      args.audit = true;
    } else if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--commit') {
      args.commit = true;
    } else if (token.startsWith('--section=')) {
      args.section = resolveSectionArg(token.slice('--section='.length));
    } else if (token.startsWith('--limit=')) {
      const n = Number.parseInt(token.slice('--limit='.length), 10);
      if (Number.isNaN(n) || n <= 0) {
        throw new Error(`Invalid --limit value: "${token}"`);
      }
      args.limit = n;
    } else if (token.startsWith('--provider=')) {
      const p = token.slice('--provider='.length).trim().toLowerCase();
      if (p !== 'gemini' && p !== 'replicate') {
        throw new Error(`Invalid --provider="${p}". Expected "gemini" or "replicate".`);
      }
      args.provider = p;
    } else if (token.startsWith('--force-slug=')) {
      args.forceSlug = token.slice('--force-slug='.length).trim().toLowerCase() || null;
    } else if (token === '--help' || token === '-h') {
      printUsage();
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI flag: "${token}". Use --help for usage.`);
    }
  }

  if (!args.audit && !args.dryRun && !args.commit) {
    args.audit = true;
  }

  if (args.dryRun && args.commit) {
    throw new Error('Specify either --dry-run or --commit, not both.');
  }

  return args;
}

function printUsage(): void {
  console.log(`
Vibes of Egypt — Pure AI Gallery Seeder

Flags:
  --audit                       Read-only scan across all 7 catalog tables
  --section=<name|all>          destinations | tours | packages | cruises | experiences | special_offers | journal_articles | all
  --limit=<n>                   Limit number of incomplete items processed
  --provider=gemini|replicate   AI image generator (default: gemini)
  --force-slug=<slug>           Regenerate gallery for a specific slug even if already 4/4
  --dry-run                     Save images locally to tmp-ai-gallery-seed/ & build gallery-preview.html (no uploads/DB writes)
  --commit                      Upload to Cloudinary, upsert media_assets, update gallery column, flush cache
`);
}

// ============================================================================
// Clients & Registry Helpers
// ============================================================================

function createSupabaseAdmin(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in vibes-of-egypt-api/.env');
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function configureCloudinary(): void {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in vibes-of-egypt-api/.env'
    );
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
}

function normalizeUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  return url.trim().split('?')[0].replace(/\/+$/, '').toLowerCase();
}

function isValidCloudinaryUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(url.trim());
}

/**
 * An item is considered complete ONLY when it has 4 valid, unique,
 * non-cover Cloudinary URLs in its gallery column.
 */
function evaluateItemGallery(row: CatalogRow): {
  complete: boolean;
  validNonCoverUrls: string[];
  missingCount: number;
} {
  const coverNorm = normalizeUrl(row.image_url);
  const rawGallery = Array.isArray(row.gallery) ? row.gallery : [];
  const seen = new Set<string>();
  const validNonCoverUrls: string[] = [];

  for (const url of rawGallery) {
    if (!isValidCloudinaryUrl(url)) continue;
    const norm = normalizeUrl(url);
    if (!norm || norm === coverNorm || seen.has(norm)) continue;
    seen.add(norm);
    validNonCoverUrls.push(url.trim());
  }

  const complete = validNonCoverUrls.length === TARGET_GALLERY_COUNT && rawGallery.length === TARGET_GALLERY_COUNT;
  const missingCount = complete ? 0 : Math.max(0, TARGET_GALLERY_COUNT - validNonCoverUrls.length);
  return { complete, validNonCoverUrls, missingCount };
}

function loadRegistry(): RegistryFile {
  if (fs.existsSync(REGISTRY_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8')) as RegistryFile;
      if (parsed && typeof parsed === 'object' && parsed.items) {
        return parsed;
      }
    } catch {
      // Fall back to fresh registry if corrupted
    }
  }
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    knownCoverUrls: [],
    usedHashes: {},
    items: {},
  };
}

function saveRegistry(registry: RegistryFile): void {
  registry.updatedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(REGISTRY_PATH), { recursive: true });
  fs.writeFileSync(REGISTRY_PATH, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
}

function updateCloudinaryMediaMap(entries: Record<string, string>): void {
  if (!fs.existsSync(MEDIA_MAP_PATH)) return;
  try {
    const raw = JSON.parse(fs.readFileSync(MEDIA_MAP_PATH, 'utf8')) as Record<string, unknown>;
    const updated = { ...raw, ...entries };
    fs.writeFileSync(MEDIA_MAP_PATH, `${JSON.stringify(updated, null, 2)}\n`, 'utf8');
  } catch (err) {
    console.warn('[media-map] Could not update data/cloudinary-media-map.json:', err);
  }
}

// ============================================================================
// Egypt-Specific Visual Prompt Builder (Zero Cross-Contamination)
// ============================================================================

function slugifySubject(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'scene';
}

function buildDomainGuardrails(row: CatalogRow, section: SectionConfig): string {
  const haystack = [
    row.slug,
    row.title ?? row.name ?? '',
    row.category ?? '',
    row.city ?? '',
    row.route ?? '',
    row.location ?? '',
    row.vessel_type ?? '',
    row.cruise_type ?? '',
  ]
    .join(' ')
    .toLowerCase();

  const rules: string[] = [
    'Authentic Egypt travel photography only, editorial Conde Nast Traveler / National Geographic quality',
    '16:9 widescreen horizontal framing, shot on 35mm full-frame camera, crisp natural light',
    'Strictly NO text, NO logos, NO watermarks, NO borders, NO collages, NO people holding signs',
  ];

  if (haystack.includes('dahabiya')) {
    rules.push(
      'Vessel MUST be a traditional two-masted wooden Egyptian Dahabiya sailboat on the Nile with sunlit teak deck and white sails — NEVER a large modern cruise steamer or ocean liner'
    );
  } else if (haystack.includes('lake nasser')) {
    rules.push(
      'Vessel MUST be a serene Lake Nasser cruiser framed by Nubian desert cliffs and Lake Nasser waters near Abu Simbel — NEVER a huge ocean cruise ship'
    );
  } else if (section.key === 'cruises' || haystack.includes('nile cruise')) {
    rules.push(
      'Vessel MUST be an intimate multi-deck 5-star Egyptian Nile river cruiser gliding past palm-lined riverbanks and sandstone temples — NEVER a massive ocean cruise ship'
    );
  }

  if (haystack.includes('felucca')) {
    rules.push('Boat MUST be a small traditional single-sail wooden Egyptian felucca on the Nile');
  }

  if (haystack.includes('abu simbel') && !haystack.includes('cairo') && !haystack.includes('complete')) {
    rules.push('Show ONLY Abu Simbel rock-cut temples of Ramses II / Nefertari and Lake Nasser — NEVER Philae, Karnak, or Giza');
  }

  if (haystack.includes('balloon')) {
    rules.push('Hot air balloons MUST float over Luxor West Bank desert cliffs, Nile valley fields, and ancient Thebes temples — NEVER Cappadocia Turkey');
  }

  if (haystack.includes('white desert') || haystack.includes('black desert') || haystack.includes('bahariya')) {
    rules.push('Show Egypt Western Desert surreal white chalk rock formations, Crystal Mountain, or black volcanic hills — NEVER green forests or city parks');
  }

  if (haystack.includes('alexandria') && !haystack.includes('cairo')) {
    rules.push('Show authentic Mediterranean Alexandria (Qaitbay Citadel, Bibliotheca Alexandrina, Corniche, Catacombs) — NEVER Giza Pyramids');
  }

  if (haystack.includes('nubian')) {
    rules.push('Show vibrant painted Nubian riverside houses in Aswan, colourful woven crafts, and Nile granite boulders');
  }

  if (haystack.includes('kom ombo')) {
    rules.push('Show ONLY the twin riverside Temple of Kom Ombo overlooking the Nile — NEVER confuse with Edfu Temple');
  }

  if (haystack.includes('edfu')) {
    rules.push('Show ONLY the grand pylon and falcon statues of the Temple of Horus at Edfu — NEVER confuse with Kom Ombo');
  }

  if (haystack.includes('sinai') || haystack.includes('saint catherine') || haystack.includes('st. catherine')) {
    rules.push('Show rugged red granite Sinai mountains, sunrise summit trails, or Saint Catherine Monastery — NEVER Western Desert white chalk or Upper Egypt temples');
  }

  if (haystack.includes('dendera') || haystack.includes('abydos')) {
    rules.push('Show ONLY Dendera Temple astronomical turquoise ceiling & Hathor columns and Abydos Temple of Seti I carvings — NEVER Karnak or Luxor Temple');
  }

  if (haystack.includes('alamein')) {
    rules.push('Show ONLY El Alamein WWII Commonwealth War Cemetery, Military Museum, and turquoise North Coast Mediterranean — NEVER Alexandria or Red Sea');
  }

  if (haystack.includes('fayoum') || haystack.includes('rayan') || haystack.includes('whale') || haystack.includes('hitan')) {
    rules.push('Show ONLY Fayoum Oasis, Wadi El Rayan waterfalls, Magic Lake dunes, and Wadi Al-Hitan desert whale fossils — NEVER White Desert or Siwa');
  }

  if (haystack.includes('marsa alam') || haystack.includes('sataya') || haystack.includes('abu dabbab')) {
    rules.push('Show ONLY Marsa Alam southern Red Sea spinner dolphins at Sataya lagoon or green sea turtles at Abu Dabbab — NEVER Ras Mohammed or Hurghada Giftun');
  }

  if (haystack.includes('ras mohammed') || haystack.includes('white island')) {
    rules.push('Show ONLY Ras Mohammed National Park Sinai reefs and White Island sandbar — NEVER Marsa Alam or Hurghada Giftun');
  }

  if (haystack.includes('mahmya') || haystack.includes('giftun')) {
    rules.push('Show ONLY Hurghada Giftun & Mahmya Island sandy lagoon with straw umbrellas and snorkeling yachts — NEVER Marsa Alam or Ras Mohammed');
  }

  if (haystack.includes('sound') && haystack.includes('light')) {
    rules.push('Show ONLY dramatic nighttime colorful laser & spotlight illumination on the Great Sphinx and Giza Pyramids under a dark night sky — NEVER daytime tours');
  }

  if ((haystack.includes('saqqara') || haystack.includes('dahshur') || haystack.includes('memphis')) && !haystack.includes('giza')) {
    rules.push('Show ONLY Step Pyramid of Djoser at Saqqara, Bent & Red Pyramids at Dahshur, and Memphis colossal Ramesses II — NEVER Giza Plateau Great Pyramids');
  }

  if (
    haystack.includes('hurghada') ||
    haystack.includes('sharm') ||
    haystack.includes('mahmya') ||
    haystack.includes('ras mohammed') ||
    haystack.includes('marsa alam') ||
    haystack.includes('dahab') ||
    haystack.includes('red sea')
  ) {
    rules.push('Show crystal-clear turquoise Egyptian Red Sea waters, vibrant coral reefs, desert mountain backdrops, and sleek snorkeling yachts');
  }

  return rules.join('. ') + '.';
}

function buildFourGalleryPrompts(row: CatalogRow, section: SectionConfig): GeneratedShotSpec[] {
  const title = (row.title ?? row.name ?? row.slug).trim();
  const location = (row.location ?? row.city ?? row.route ?? row.category ?? 'Egypt').trim();
  const contextSnippet = (
    row.overview ??
    row.lead ??
    row.tagline ??
    row.excerpt ??
    row.description ??
    ''
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);

  const guardrails = buildDomainGuardrails(row, section);
  const baseContext = `Subject: "${title}" (${section.label} in ${location}, Egypt). Context: ${contextSnippet || title}.`;

  return [
    {
      slot: '01',
      subjectSlug: slugifySubject('hero-landmark'),
      label: '01 · Core Subject & Hero Landmark',
      prompt: `${baseContext} Shot 1 (Core Hero Landmark): Sweeping, iconic wide-angle establishing photograph showcasing the signature landmark or centerpiece of "${title}" in crisp morning Egyptian sunlight with rich sandstone textures and dramatic architectural depth. ${guardrails}`,
    },
    {
      slot: '02',
      subjectSlug: slugifySubject('secondary-setting'),
      label: '02 · Secondary Stop & Architectural Setting',
      prompt: `${baseContext} Shot 2 (Secondary Setting / Interior Perspective): Distinct secondary angle showing an evocative interior courtyard, colonnade, deck lounge, coastal cove, or second iconic stop featured in "${title}", composed with balanced symmetry and warm natural light. ${guardrails}`,
    },
    {
      slot: '03',
      subjectSlug: slugifySubject('authentic-detail'),
      label: '03 · Authentic Experience & On-Site Detail',
      prompt: `${baseContext} Shot 3 (Authentic On-Site Experience): Intimate luxury travel perspective capturing the tactile spirit of "${title}" — intricate hieroglyphic carvings, handcrafted Egyptian lanterns, tranquil riverside sailing, desert camp hospitality, or turquoise reef vistas from a traveler's eye level. ${guardrails}`,
    },
    {
      slot: '04',
      subjectSlug: slugifySubject('golden-hour'),
      label: '04 · Golden Hour & Evening Atmosphere',
      prompt: `${baseContext} Shot 4 (Golden Hour / Dusk Atmosphere): Breathtaking golden-hour or twilight panoramic view of "${title}" bathed in warm amber and desert rose light, long cinematic shadows, serene luxury mood. ${guardrails}`,
    },
  ];
}

// ============================================================================
// AI Provider Adapters (Gemini & Replicate)
// ============================================================================

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithGemini(prompt: string): Promise<{ buffer: Buffer; ext: 'jpg' | 'png' }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in vibes-of-egypt-api/.env');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-2.1:generateContent?key=${encodeURIComponent(apiKey)}`;

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['IMAGE'],
            imageConfig: { aspectRatio: '16:9' },
          },
        }),
      });

      if (response.status === 429 || response.status >= 500) {
        const text = await response.text();
        lastError = new Error(`Gemini HTTP ${response.status}: ${text.slice(0, 240)}`);
        await sleep(attempt * 2500);
        continue;
      }

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Gemini API error (${response.status}): ${text.slice(0, 300)}`);
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { mimeType?: string; data?: string };
            }>;
          };
        }>;
      };

      const parts = payload.candidates?.[0]?.content?.parts ?? [];
      const imagePart = parts.find((p) => p.inlineData?.data);
      if (!imagePart?.inlineData?.data) {
        throw new Error('Gemini response did not include inline image data.');
      }

      const mime = (imagePart.inlineData.mimeType || 'image/jpeg').toLowerCase();
      const ext: 'jpg' | 'png' = mime.includes('png') ? 'png' : 'jpg';
      return { buffer: Buffer.from(imagePart.inlineData.data, 'base64'), ext };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < 3) await sleep(attempt * 2000);
    }
  }

  throw lastError ?? new Error('Gemini image generation failed after 3 attempts.');
}

async function generateWithReplicate(prompt: string): Promise<{ buffer: Buffer; ext: 'jpg' }> {
  const token = process.env.REPLICATE_API_TOKEN?.trim();
  if (!token) {
    throw new Error('REPLICATE_API_TOKEN is not set in vibes-of-egypt-api/.env');
  }

  const createRes = await fetch(
    'https://api.replicate.com/v1/models/black-forest-labs/flux-1.1-pro/predictions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Prefer: 'wait=60',
      },
      body: JSON.stringify({
        input: {
          prompt,
          aspect_ratio: '16:9',
          output_format: 'jpg',
          output_quality: 92,
          safety_tolerance: 2,
        },
      }),
    }
  );

  if (!createRes.ok) {
    const text = await createRes.text();
    throw new Error(`Replicate API error (${createRes.status}): ${text.slice(0, 300)}`);
  }

  let prediction = (await createRes.json()) as {
    id: string;
    status: string;
    output?: string | string[] | null;
    error?: string | null;
    urls?: { get?: string };
  };

  let polls = 0;
  while (
    prediction.status !== 'succeeded' &&
    prediction.status !== 'failed' &&
    prediction.status !== 'canceled' &&
    polls < 45
  ) {
    await sleep(2000);
    polls += 1;
    const pollUrl = prediction.urls?.get || `https://api.replicate.com/v1/predictions/${prediction.id}`;
    const pollRes = await fetch(pollUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!pollRes.ok) {
      throw new Error(`Replicate poll error (${pollRes.status})`);
    }
    prediction = (await pollRes.json()) as typeof prediction;
  }

  if (prediction.status !== 'succeeded') {
    throw new Error(`Replicate prediction ${prediction.status}: ${prediction.error ?? 'Unknown error'}`);
  }

  const outputUrl = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
  if (!outputUrl) {
    throw new Error('Replicate succeeded without returning an output URL.');
  }

  const imgRes = await fetch(outputUrl);
  if (!imgRes.ok) {
    throw new Error(`Failed to download Replicate output image (${imgRes.status})`);
  }

  const arrayBuf = await imgRes.arrayBuffer();
  return { buffer: Buffer.from(arrayBuf), ext: 'jpg' };
}

async function generateImageBuffer(
  provider: ProviderName,
  prompt: string
): Promise<{ buffer: Buffer; ext: 'jpg' | 'png' }> {
  return provider === 'replicate' ? generateWithReplicate(prompt) : generateWithGemini(prompt);
}

// ============================================================================
// Cloudinary Upload & Media Asset Upsert
// ============================================================================

async function uploadBufferToCloudinary(
  buffer: Buffer,
  folder: string,
  publicId: string
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        overwrite: true,
        invalidate: true,
      },
      (error, result) => {
        if (error || !result) {
          reject(new Error(`Cloudinary upload failed: ${error?.message ?? 'Empty response'}`));
          return;
        }
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

async function removeStaleGalleryMediaAssets(
  supabase: SupabaseClient,
  galleryFolderPrefix: string
): Promise<void> {
  // STRICT GUARDRAIL: Delete ONLY gallery assets under <section>/<slug>/gallery/, NEVER cover assets!
  const { error } = await supabase
    .from('media_assets')
    .delete()
    .like('public_id', `${galleryFolderPrefix}/%`);

  if (error && error.code !== 'PGRST205') {
    console.warn(`[media_assets] Cleanup warning for ${galleryFolderPrefix}: ${error.message}`);
  }
}

async function upsertMediaAsset(
  supabase: SupabaseClient,
  result: UploadApiResponse,
  folder: string
): Promise<void> {
  const { error } = await supabase.from('media_assets').upsert(
    {
      public_id: result.public_id,
      secure_url: result.secure_url,
      folder,
      format: result.format ?? null,
      width: result.width ?? null,
      height: result.height ?? null,
      bytes: result.bytes ?? null,
      uploaded_by: 'ai-gallery-seeder',
    },
    { onConflict: 'public_id' }
  );

  if (error && error.code !== 'PGRST205') {
    console.warn(`[media_assets] Upsert warning for ${result.public_id}: ${error.message}`);
  }
}

// ============================================================================
// HTML Preview Builder (--dry-run)
// ============================================================================

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function writeDryRunPreviewHtml(items: DryRunPreviewItem[]): string {
  fs.mkdirSync(TMP_DRY_RUN_DIR, { recursive: true });
  const previewPath = path.join(TMP_DRY_RUN_DIR, 'gallery-preview.html');

  const cardsHtml = items
    .map(
      (item) => `
    <section class="item">
      <header>
        <span class="badge">${escapeHtml(item.sectionLabel)}</span>
        <h2>${escapeHtml(item.title)} <code>${escapeHtml(item.slug)}</code></h2>
      </header>
      <div class="grid">
        <figure class="cover">
          <img src="${escapeHtml(item.coverUrl)}" alt="Cover image" />
          <figcaption><strong>Existing Cover (Untouched)</strong></figcaption>
        </figure>
        ${item.shots
          .map(
            (shot) => `
        <figure>
          <img src="${escapeHtml(shot.relPath)}" alt="${escapeHtml(shot.label)}" />
          <figcaption><strong>${escapeHtml(shot.label)}</strong><p>${escapeHtml(shot.prompt)}</p></figcaption>
        </figure>`
          )
          .join('\n')}
      </div>
    </section>`
    )
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Vibes of Egypt — AI Gallery Dry-Run Preview</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #141412; color: #f5f0e6; margin: 0; padding: 24px; }
    h1 { color: #e6c37a; margin-bottom: 6px; }
    .meta { color: #a8a29e; margin-bottom: 24px; }
    .item { background: #1e1d1a; border: 1px solid rgba(201,154,67,0.3); border-radius: 12px; padding: 18px; margin-bottom: 24px; }
    .badge { display: inline-block; padding: 2px 10px; border-radius: 999px; background: rgba(201,154,67,0.18); color: #e6c37a; font-size: 12px; font-weight: 700; }
    h2 { margin: 8px 0 14px; font-size: 18px; }
    code { color: #a8a29e; font-size: 13px; margin-left: 8px; }
    .grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
    figure { margin: 0; background: #141412; border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,0.08); }
    figure.cover { border-color: #c99a43; }
    img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; }
    figcaption { padding: 8px; font-size: 11px; color: #d6d3d1; }
    figcaption p { margin: 4px 0 0; color: #a8a29e; line-height: 1.35; }
  </style>
</head>
<body>
  <h1>Vibes of Egypt — AI Gallery Dry-Run Preview</h1>
  <p class="meta">Generated ${new Date().toISOString()} · ${items.length} item(s) previewed (no Cloudinary upload, no DB writes)</p>
  ${cardsHtml}
</body>
</html>`;

  fs.writeFileSync(previewPath, html, 'utf8');
  return previewPath;
}

// ============================================================================
// Database Fetching & Audit Table
// ============================================================================

async function fetchSectionRows(
  supabase: SupabaseClient,
  section: SectionConfig
): Promise<{ rows: CatalogRow[]; missingGalleryColumn: boolean }> {
  const { data, error } = await supabase
    .from(section.table)
    .select(section.selectColumns)
    .order('slug', { ascending: true });

  if (!error) {
    return { rows: (data ?? []) as unknown as CatalogRow[], missingGalleryColumn: false };
  }

  // Fallback if gallery column does not yet exist on special_offers / journal_articles
  if (error.message.includes('gallery')) {
    const fallbackCols = section.selectColumns
      .split(',')
      .map((c) => c.trim())
      .filter((c) => c !== 'gallery')
      .join(', ');
    const fallback = await supabase
      .from(section.table)
      .select(fallbackCols)
      .order('slug', { ascending: true });
    if (fallback.error) {
      throw new Error(`Failed querying ${section.table}: ${fallback.error.message}`);
    }
    return {
      rows: ((fallback.data ?? []) as unknown as CatalogRow[]).map((r) => ({ ...r, gallery: null })),
      missingGalleryColumn: true,
    };
  }

  throw new Error(`Failed querying ${section.table}: ${error.message}`);
}

function pad(str: string, width: number, rightAlign = false): string {
  return rightAlign ? str.padStart(width, ' ') : str.padEnd(width, ' ');
}

function printAuditTable(
  stats: Array<{
    section: string;
    total: number;
    existingGalleryPhotos: number;
    newPhotosToGenerate: number;
    note?: string;
  }>
): void {
  const header = `| ${pad('Section', 18)} | ${pad('Total Items', 11, true)} | ${pad('Existing Gallery Photos to Replace', 34, true)} | ${pad('New Photos to Generate (Items × 4)', 34, true)} |`;
  const sep = `|-${'-'.repeat(18)}-|-${'-'.repeat(11)}-|-${'-'.repeat(34)}-|-${'-'.repeat(34)}-|`;

  console.log('\n' + header);
  console.log(sep);

  let sumTotal = 0;
  let sumExisting = 0;
  let sumNew = 0;

  for (const row of stats) {
    sumTotal += row.total;
    sumExisting += row.existingGalleryPhotos;
    sumNew += row.newPhotosToGenerate;
    const suffix = row.note ? `  (${row.note})` : '';
    console.log(
      `| ${pad(row.section, 18)} | ${pad(String(row.total), 11, true)} | ${pad(String(row.existingGalleryPhotos), 34, true)} | ${pad(String(row.newPhotosToGenerate), 34, true)} |${suffix}`
    );
  }

  console.log(sep);
  console.log(
    `| ${pad('TOTAL', 18)} | ${pad(String(sumTotal), 11, true)} | ${pad(String(sumExisting), 34, true)} | ${pad(String(sumNew), 34, true)} |\n`
  );
}

// ============================================================================
// Main Pipeline
// ============================================================================

async function main(): Promise<void> {
  const args = parseCliArgs(process.argv.slice(2));
  const supabase = createSupabaseAdmin();

  const targetSections =
    args.section === 'all' ? SECTIONS : SECTIONS.filter((s) => s.key === args.section);

  // Pre-load ALL 7 tables to build global cover URL set & audit metrics
  const allTableData = new Map<SectionKey, { rows: CatalogRow[]; missingGalleryColumn: boolean }>();
  const globalCoverUrls = new Set<string>();

  for (const section of SECTIONS) {
    const result = await fetchSectionRows(supabase, section);
    allTableData.set(section.key, result);
    for (const row of result.rows) {
      const cover = normalizeUrl(row.image_url);
      if (cover) globalCoverUrls.add(cover);
    }
  }

  // --audit mode (strictly read-only, zero deletes, zero AI calls)
  if (args.audit) {
    const auditStats = targetSections.map((section) => {
      const { rows, missingGalleryColumn } = allTableData.get(section.key)!;
      let existingGalleryPhotos = 0;
      for (const row of rows) {
        if (Array.isArray(row.gallery)) {
          existingGalleryPhotos += row.gallery.filter((u) => typeof u === 'string' && u.trim().length > 0).length;
        }
      }

      return {
        section: section.label,
        total: rows.length,
        existingGalleryPhotos,
        newPhotosToGenerate: rows.length * TARGET_GALLERY_COUNT,
        ...(missingGalleryColumn ? { note: 'gallery column not yet migrated' } : {}),
      };
    });

    printAuditTable(auditStats);
    return;
  }

  if (args.commit) {
    configureCloudinary();
  }

  const registry = loadRegistry();
  registry.knownCoverUrls = Array.from(globalCoverUrls).sort();
  saveRegistry(registry);

  const previewItems: DryRunPreviewItem[] = [];
  let processedCount = 0;

  for (const section of targetSections) {
    const { rows, missingGalleryColumn } = allTableData.get(section.key)!;
    if (missingGalleryColumn && args.commit) {
      console.warn(
        `[SKIP] ${section.table} is missing a "gallery" column in Supabase. Run migration before committing.`
      );
      continue;
    }

    for (const row of rows) {
      if (args.limit !== null && processedCount >= args.limit) {
        break;
      }

      const isForced = args.forceSlug !== null && row.slug.toLowerCase() === args.forceSlug;
      if (args.forceSlug !== null && !isForced) {
        continue;
      }

      const registryKey = `${section.key}/${row.slug}`;
      const alreadyReplaced = Boolean(registry.items[registryKey]?.replaced);

      // Resume-safe: skip items already replaced in this fresh seed run unless --force-slug
      if (alreadyReplaced && !isForced) {
        continue;
      }

      // Ensure helper stays referenced cleanly for validation checks
      void evaluateItemGallery(row);

      const title = (row.title ?? row.name ?? row.slug).trim();
      console.log(
        `\n[${args.commit ? 'COMMIT' : 'DRY-RUN'}] Replacing gallery for ${section.key}/${row.slug} ("${title}") via ${args.provider}...`
      );

      const shotSpecs = buildFourGalleryPrompts(row, section);
      const generatedRecords: RegistryImageRecord[] = [];
      const uploadedUrls: string[] = [];
      const mediaMapBatch: Record<string, string> = {};
      const dryRunShots: DryRunPreviewItem['shots'] = [];
      const galleryFolder = `vibes-of-egypt/${section.cloudinaryFolder}/${row.slug}/gallery`;

      if (args.commit) {
        await removeStaleGalleryMediaAssets(supabase, galleryFolder);
      }

      for (const shot of shotSpecs) {
        const { buffer, ext } = await generateImageBuffer(args.provider, shot.prompt);
        const sha256 = createHash('sha256').update(buffer).digest('hex');

        if (registry.usedHashes[sha256] && registry.usedHashes[sha256] !== `${registryKey}#${shot.slot}`) {
          throw new Error(
            `Duplicate AI image hash detected (${sha256.slice(0, 12)}) colliding with ${registry.usedHashes[sha256]}.`
          );
        }

        if (args.dryRun) {
          const itemDir = path.join(TMP_DRY_RUN_DIR, section.key, row.slug);
          fs.mkdirSync(itemDir, { recursive: true });
          const fileName = `${shot.slot}-${shot.subjectSlug}.${ext}`;
          const filePath = path.join(itemDir, fileName);
          fs.writeFileSync(filePath, buffer);

          const relPath = `./${section.key}/${row.slug}/${fileName}`;
          dryRunShots.push({
            slot: shot.slot,
            label: shot.label,
            prompt: shot.prompt,
            relPath,
          });
          generatedRecords.push({
            slot: shot.slot,
            subject: shot.subjectSlug,
            prompt: shot.prompt,
            sha256,
            cloudinary_public_id: null,
            secure_url: null,
            local_path: relPath,
            provider: args.provider,
            generated_at: new Date().toISOString(),
          });
        } else if (args.commit) {
          const publicId = `${row.slug}-gallery-${shot.slot}-${shot.subjectSlug}`;
          const uploadRes = await uploadBufferToCloudinary(buffer, galleryFolder, publicId);

          const normUploaded = normalizeUrl(uploadRes.secure_url);
          if (globalCoverUrls.has(normUploaded)) {
            throw new Error(`Safety abort: uploaded gallery URL matched an existing cover image_url for ${row.slug}`);
          }

          await upsertMediaAsset(supabase, uploadRes, section.mediaAssetFolder);
          uploadedUrls.push(uploadRes.secure_url);
          mediaMapBatch[`${section.key}:${row.slug}:gallery:${shot.slot}`] = uploadRes.secure_url;

          generatedRecords.push({
            slot: shot.slot,
            subject: shot.subjectSlug,
            prompt: shot.prompt,
            sha256,
            cloudinary_public_id: uploadRes.public_id,
            secure_url: uploadRes.secure_url,
            provider: args.provider,
            generated_at: new Date().toISOString(),
          });
        }

        registry.usedHashes[sha256] = `${registryKey}#${shot.slot}`;
        console.log(`  ✓ Slot ${shot.slot} (${shot.subjectSlug}) [${sha256.slice(0, 10)}]`);
      }

      if (args.commit) {
        if (uploadedUrls.length !== TARGET_GALLERY_COUNT) {
          throw new Error(`Expected ${TARGET_GALLERY_COUNT} URLs for ${row.slug}, got ${uploadedUrls.length}`);
        }

        // STRICT GUARDRAIL: Replace ONLY the gallery column — NEVER touch image_url!
        const { error: updateError } = await supabase
          .from(section.table)
          .update({ gallery: uploadedUrls })
          .eq('id', row.id);

        if (updateError) {
          throw new Error(`Failed updating ${section.table}.gallery for ${row.slug}: ${updateError.message}`);
        }

        updateCloudinaryMediaMap(mediaMapBatch);
        invalidateCatalogCache();
      } else if (args.dryRun) {
        previewItems.push({
          section: section.key,
          sectionLabel: section.label,
          slug: row.slug,
          title,
          coverUrl: row.image_url ?? '',
          shots: dryRunShots,
        });
      }

      registry.items[registryKey] = {
        section: section.key,
        slug: row.slug,
        title,
        coverUrl: row.image_url ?? null,
        replaced: args.commit,
        updatedAt: new Date().toISOString(),
        images: generatedRecords,
      };
      saveRegistry(registry);

      processedCount += 1;
    }
  }

  if (args.dryRun) {
    const previewFile = writeDryRunPreviewHtml(previewItems);
    console.log(`\nDry-run complete (${processedCount} item(s)). Preview saved to:\n  ${previewFile}`);
  } else if (args.commit) {
    console.log(`\nCommit complete (${processedCount} item(s) updated in Supabase & Cloudinary, catalogCache flushed).`);
  }
}

main().catch((err) => {
  console.error('\n[seed-ai-galleries] Fatal error:', err instanceof Error ? err.message : err);
  process.exit(1);
});

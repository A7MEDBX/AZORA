import fs from 'node:fs/promises';
import path from 'node:path';
import type { UploadApiResponse } from 'cloudinary';
import { getCloudinary } from '../../config/cloudinary';
import { getSupabaseClient } from '../../config/supabase';
import { CLOUDINARY_NAMESPACE, type UploadFolder } from '../../validators/admin/upload.admin.validator';
import { MEDIA_REGISTRY } from './mediaRegistry';
import type { CloudinaryMediaEntry, CloudinaryMediaMap, MediaSlotSpec } from './types';

const DATA_DIR = path.resolve(__dirname, '../../../data');
const MEDIA_MAP_PATH = path.join(DATA_DIR, 'cloudinary-media-map.json');

const BLOCKED_DOMAINS = [
  'oxenofegypttours.com',
  'egyptratrips.com',
  'shutterstock.com',
  'gettyimages.com',
  'istockphoto.com',
  'alamy.com',
  'dreamstime.com',
  '123rf.com',
  'depositphotos.com',
  'vecteezy.com',
];

const EXCLUDED_TITLE_REGEX =
  /\b(map|plan|diagram|chart|logo|icon|flag|coat|stamp|coin|drawing|sketch|engraving|illustration|postcard|poster|book|page|djvu|pdf|scan|lithograph|etching|painting|mural_copy|hieroglyph_chart|blank|outline|locator|location_map|relief_map|topo|aerial_map|18\d\d|19[0-4]\d|bw|b&w|monochrome|sepia|portrait_of)\b/i;

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MIN_FILE_BYTES = 35_000;
const MIN_WIDTH_PX = 800;
const PREFERRED_MIN_WIDTH_PX = 1200;

const USER_AGENT =
  'VibesOfEgyptCatalogMediaBot/1.0 (https://vibesofegypt.com; boutique travel media sync)';

interface WikiCandidate {
  title: string;
  downloadUrl: string;
  originalUrl: string;
  width: number;
  height: number;
  size: number;
  mime: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function assertAllowedCandidateUrl(url: string): void {
  const lower = url.toLowerCase();
  for (const blocked of BLOCKED_DOMAINS) {
    if (lower.includes(blocked)) {
      throw new Error(
        `[Media Security Guard] Blocked domain "${blocked}" detected in candidate URL: ${url}`
      );
    }
  }
  if (lower.includes('watermark')) {
    throw new Error(`[Media Security Guard] Watermark indicator detected in URL: ${url}`);
  }
}

async function searchWikimediaCommons(query: string): Promise<WikiCandidate[]> {
  const endpoint = new URL('https://commons.wikimedia.org/w/api.php');
  endpoint.searchParams.set('action', 'query');
  endpoint.searchParams.set('generator', 'search');
  endpoint.searchParams.set('gsrnamespace', '6');
  endpoint.searchParams.set('gsrsearch', query);
  endpoint.searchParams.set('gsrlimit', '18');
  endpoint.searchParams.set('prop', 'imageinfo');
  endpoint.searchParams.set('iiprop', 'url|size|mime');
  endpoint.searchParams.set('iiurlwidth', '1600');
  endpoint.searchParams.set('format', 'json');

  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(endpoint.toString(), {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: controller.signal,
      });
      if (res.status === 429 || res.status >= 500) {
        clearTimeout(timer);
        await sleep(2500 * attempt);
        continue;
      }
      if (!res.ok) return [];

      const data = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              title?: string;
              imageinfo?: Array<{
                url?: string;
                thumburl?: string;
                width?: number;
                height?: number;
                size?: number;
                mime?: string;
              }>;
            }
          >;
        };
      };

      const pages = Object.values(data.query?.pages ?? {});
      const candidates: WikiCandidate[] = [];

      for (const page of pages) {
        const title = page.title ?? '';
        const info = page.imageinfo?.[0];
        if (!info || !info.url || !info.mime) continue;
        if (!ALLOWED_MIMES.has(info.mime.toLowerCase())) continue;
        if (EXCLUDED_TITLE_REGEX.test(title)) continue;

        const w = info.width ?? 0;
        const h = info.height ?? 0;
        const sz = info.size ?? 0;
        if (w < MIN_WIDTH_PX || h < 500 || sz < MIN_FILE_BYTES) continue;

        const aspect = w / h;
        if (aspect < 1.15 || aspect > 2.5) continue;

        const downloadUrl = info.thumburl || info.url;
        assertAllowedCandidateUrl(downloadUrl);

        candidates.push({
          title,
          downloadUrl,
          originalUrl: info.url,
          width: w,
          height: h,
          size: sz,
          mime: info.mime.toLowerCase(),
        });
      }

      candidates.sort((a, b) => {
        const aHi = a.width >= PREFERRED_MIN_WIDTH_PX ? 1 : 0;
        const bHi = b.width >= PREFERRED_MIN_WIDTH_PX ? 1 : 0;
        if (aHi !== bHi) return bHi - aHi;
        const aAspectDiff = Math.abs(a.width / a.height - 1.5);
        const bAspectDiff = Math.abs(b.width / b.height - 1.5);
        return aAspectDiff - bAspectDiff;
      });

      return candidates;
    } catch {
      if (attempt < 3) await sleep(2000 * attempt);
    } finally {
      clearTimeout(timer);
    }
  }
  return [];
}

async function downloadAndVerifyImage(url: string): Promise<{ buffer: Buffer; mime: string } | null> {
  assertAllowedCandidateUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'image/jpeg,image/png,image/webp,*/*' },
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const rawMime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_MIMES.has(rawMime)) return null;

    const arrayBuf = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    if (buffer.byteLength < MIN_FILE_BYTES) return null;

    return { buffer, mime: rawMime };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function uploadBufferToCloudinary(
  buffer: Buffer,
  folder: UploadFolder,
  key: string
): Promise<UploadApiResponse> {
  const cloudinary = getCloudinary();
  const targetFolder = `${CLOUDINARY_NAMESPACE}/${folder}`;

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: targetFolder,
            public_id: key,
            resource_type: 'image',
            overwrite: true,
            unique_filename: false,
          },
          (err, res) => {
            if (err || !res) {
              reject(new Error(`Cloudinary upload failed for ${key}: ${err?.message ?? 'unknown'}`));
              return;
            }
            resolve(res);
          }
        );
        stream.end(buffer);
      });
      return result;
    } catch (err: unknown) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < 3) {
        await sleep(1000 * attempt);
      }
    }
  }
  throw lastError ?? new Error(`Cloudinary upload failed for ${key}`);
}

async function upsertMediaAssetRows(entries: CloudinaryMediaEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const supabase = getSupabaseClient();
  const rows = entries.map((entry) => ({
    public_id: entry.publicId,
    secure_url: entry.secureUrl,
    folder: entry.folder,
    format: entry.format,
    width: entry.width,
    height: entry.height,
    bytes: entry.bytes,
    uploaded_by: 'catalog-seeder',
  }));

  let lastMessage = 'unknown';
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const { error } = await supabase
        .from('media_assets')
        .upsert(rows, { onConflict: 'public_id' });
      if (!error) return;
      lastMessage = error.message;
    } catch (err: unknown) {
      lastMessage = err instanceof Error ? err.message : String(err);
    }
    if (attempt < 4) await sleep(1200 * attempt);
  }
  throw new Error(`Failed to upsert public.media_assets (${entries.length} rows): ${lastMessage}`);
}

async function loadExistingMap(): Promise<CloudinaryMediaMap> {
  try {
    const raw = await fs.readFile(MEDIA_MAP_PATH, 'utf8');
    return JSON.parse(raw) as CloudinaryMediaMap;
  } catch {
    return {};
  }
}

async function saveMap(map: CloudinaryMediaMap): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(MEDIA_MAP_PATH, JSON.stringify(map, null, 2), 'utf8');
}

async function syncSlot(
  slot: MediaSlotSpec,
  usedSourceUrls: Set<string>
): Promise<CloudinaryMediaEntry> {
  const candidateUrls: string[] = [];

  for (const query of slot.searchQueries) {
    await sleep(900);
    const hits = await searchWikimediaCommons(query);
    for (const hit of hits) {
      if (usedSourceUrls.has(hit.originalUrl)) continue;
      if (
        slot.excludeTerms?.some((term) => hit.title.toLowerCase().includes(term.toLowerCase()))
      ) {
        continue;
      }
      if (!candidateUrls.includes(hit.downloadUrl)) {
        candidateUrls.push(hit.downloadUrl);
      }
    }
    if (candidateUrls.length >= 3) break;
  }

  for (const fb of slot.fallbackUrls ?? []) {
    assertAllowedCandidateUrl(fb);
    if (!usedSourceUrls.has(fb) && !candidateUrls.includes(fb)) {
      candidateUrls.push(fb);
    }
  }

  for (const url of candidateUrls) {
    const downloaded = await downloadAndVerifyImage(url);
    if (!downloaded) continue;

    const uploaded = await uploadBufferToCloudinary(downloaded.buffer, slot.folder, slot.key);
    if (uploaded.width < MIN_WIDTH_PX) {
      // Reject low-res upload and clean it up
      const cloudinary = getCloudinary();
      await cloudinary.uploader.destroy(uploaded.public_id, { resource_type: 'image' });
      continue;
    }

    const entry: CloudinaryMediaEntry = {
      key: slot.key,
      folder: slot.folder,
      region: slot.region,
      subject: slot.subject,
      sourceUrl: url,
      publicId: uploaded.public_id,
      secureUrl: uploaded.secure_url,
      format: uploaded.format,
      width: uploaded.width,
      height: uploaded.height,
      bytes: uploaded.bytes,
      syncedAt: new Date().toISOString(),
    };

    usedSourceUrls.add(url);
    return entry;
  }

  throw new Error(
    `[catalog:media] Could not find a verified high-res photograph for slot "${slot.key}" (${slot.subject}). Tried ${candidateUrls.length} candidates.`
  );
}

async function run(): Promise<void> {
  console.log(`[catalog:media] Syncing ${MEDIA_REGISTRY.length} unique Egypt media slots to Cloudinary...`);
  const mediaMap = await loadExistingMap();

  // Verify existing cached entries never violate domain blocks & track used source URLs
  const usedSourceUrls = new Set<string>();
  for (const entry of Object.values(mediaMap)) {
    assertAllowedCandidateUrl(entry.sourceUrl);
    usedSourceUrls.add(entry.sourceUrl);
  }

  let reusedCount = 0;
  let uploadedCount = 0;
  const pendingSlots: { index: number; slot: MediaSlotSpec }[] = [];

  for (let i = 0; i < MEDIA_REGISTRY.length; i++) {
    const slot = MEDIA_REGISTRY[i];
    const existing = mediaMap[slot.key];

    if (
      existing &&
      existing.secureUrl.startsWith('https://res.cloudinary.com/') &&
      existing.width >= MIN_WIDTH_PX &&
      existing.bytes >= MIN_FILE_BYTES
    ) {
      reusedCount++;
      continue;
    }
    pendingSlots.push({ index: i, slot });
  }

  console.log(
    `[catalog:media] Reused ${reusedCount} cached Cloudinary assets; ${pendingSlots.length} remaining to sync...`
  );

  // Polite sequential sync with incremental map checkpointing (avoids Wikimedia 429)
  let cursor = 0;
  let saveLock: Promise<void> = Promise.resolve();
  const workerCount = Math.min(1, pendingSlots.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < pendingSlots.length) {
      const current = pendingSlots[cursor++];
      const { index, slot } = current;
      console.log(
        `[catalog:media] (${index + 1}/${MEDIA_REGISTRY.length}) Sourcing & uploading "${slot.key}" [${slot.region}]...`
      );
      const synced = await syncSlot(slot, usedSourceUrls);
      mediaMap[slot.key] = synced;
      uploadedCount++;
      console.log(
        `   -> Uploaded ${synced.publicId} (${synced.width}x${synced.height}, ${Math.round(synced.bytes / 1024)} KB)`
      );
      saveLock = saveLock.then(() => saveMap(mediaMap));
      await saveLock;
    }
  });
  await Promise.all(workers);

  await saveMap(mediaMap);
  await upsertMediaAssetRows(Object.values(mediaMap));

  const entries = Object.values(mediaMap);
  const minWidth = Math.min(...entries.map((e) => e.width));
  const avgWidth = Math.round(entries.reduce((s, e) => s + e.width, 0) / entries.length);
  console.log('\n[catalog:media] Cloudinary Media Sync Complete:');
  console.table({
    total_slots: MEDIA_REGISTRY.length,
    newly_uploaded: uploadedCount,
    idempotently_reused: reusedCount,
    min_width_px: minWidth,
    avg_width_px: avgWidth,
  });
}

run().catch((err: unknown) => {
  console.error('[catalog:media] Fatal error:', err);
  process.exit(1);
});

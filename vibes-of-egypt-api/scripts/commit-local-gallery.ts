#!/usr/bin/env tsx
/**
 * Commits locally generated 4-image galleries into Cloudinary + Supabase
 * with strict zero-duplication registry enforcement.
 * NEVER touches `image_url` (cover photo).
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { createClient } from '@supabase/supabase-js';

const API_ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(API_ROOT, '.env') });

const REGISTRY_PATH = path.join(API_ROOT, 'data', 'ai-gallery-registry.json');
const MEDIA_MAP_PATH = path.join(API_ROOT, 'data', 'cloudinary-media-map.json');

interface ShotInput {
  slot: '01' | '02' | '03' | '04';
  subject: string;
  prompt: string;
  localFilePath: string;
}

interface ItemInput {
  section: string;
  table: string;
  cloudinaryFolder: string;
  mediaAssetFolder: string;
  slug: string;
  title: string;
  shots: ShotInput[];
}

function normalizeUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  return url.trim().split('?')[0].replace(/\/+$/, '').toLowerCase();
}

function uploadBuffer(buffer: Buffer, folder: string, publicId: string): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        overwrite: true,
        invalidate: true,
        transformation: [{ width: 1920, crop: 'limit', quality: 'auto:good' }],
      },
      (err, res) => {
        if (err || !res) reject(new Error(err?.message ?? 'Upload failed'));
        else resolve(res);
      }
    );
    stream.end(buffer);
  });
}

async function main() {
  const manifestPath = process.argv[2];
  if (!manifestPath || !fs.existsSync(manifestPath)) {
    throw new Error('Usage: npx tsx scripts/commit-local-gallery.ts <manifest.json>');
  }

  const supabase = createClient(
    process.env.SUPABASE_URL!.trim(),
    process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME!.trim(),
    api_key: process.env.CLOUDINARY_API_KEY!.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET!.trim(),
    secure: true,
  });

  const items = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ItemInput[];

  let registry: {
    version: 1;
    updatedAt: string;
    knownCoverUrls: string[];
    usedHashes: Record<string, string>;
    items: Record<string, unknown>;
  } = {
    version: 1,
    updatedAt: new Date().toISOString(),
    knownCoverUrls: [],
    usedHashes: {},
    items: {},
  };

  if (fs.existsSync(REGISTRY_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
      if (parsed && parsed.items) registry = parsed;
    } catch {
      // fresh
    }
  }

  const mediaMap: Record<string, unknown> = fs.existsSync(MEDIA_MAP_PATH)
    ? JSON.parse(fs.readFileSync(MEDIA_MAP_PATH, 'utf8'))
    : {};

  for (const item of items) {
    if (item.shots.length !== 4) {
      throw new Error(`Item ${item.slug} must have exactly 4 shots, got ${item.shots.length}`);
    }

    const { data: dbRow, error: fetchErr } = await supabase
      .from(item.table)
      .select('id, slug, image_url')
      .eq('slug', item.slug)
      .single();

    if (fetchErr || !dbRow) {
      throw new Error(`Row not found for ${item.table}/${item.slug}: ${fetchErr?.message}`);
    }

    const galleryFolder = `vibes-of-egypt/${item.cloudinaryFolder}/${item.slug}/gallery`;

    // Clean stale gallery-only media_assets for this item (NEVER touches cover)
    await supabase.from('media_assets').delete().like('public_id', `${galleryFolder}/%`);

    const uploadedUrls: string[] = [];
    const regImages: unknown[] = [];
    const registryKey = `${item.section}/${item.slug}`;

    for (const shot of item.shots) {
      const buf = fs.readFileSync(shot.localFilePath);
      const sha256 = createHash('sha256').update(buf).digest('hex');

      if (registry.usedHashes[sha256] && registry.usedHashes[sha256] !== `${registryKey}#${shot.slot}`) {
        throw new Error(`Duplicate hash ${sha256.slice(0, 12)} on ${registryKey}#${shot.slot}`);
      }

      const publicId = `${item.slug}-gallery-${shot.slot}-${shot.subject}`;
      const uploadRes = await uploadBuffer(buf, galleryFolder, publicId);

      if (normalizeUrl(uploadRes.secure_url) === normalizeUrl(dbRow.image_url)) {
        throw new Error(`Safety abort: gallery URL matched cover for ${item.slug}`);
      }

      await supabase.from('media_assets').upsert(
        {
          public_id: uploadRes.public_id,
          secure_url: uploadRes.secure_url,
          folder: item.mediaAssetFolder,
          format: uploadRes.format ?? null,
          width: uploadRes.width ?? null,
          height: uploadRes.height ?? null,
          bytes: uploadRes.bytes ?? null,
          uploaded_by: 'ai-gallery-seeder',
        },
        { onConflict: 'public_id' }
      );

      uploadedUrls.push(uploadRes.secure_url);
      mediaMap[`${item.section}:${item.slug}:gallery:${shot.slot}`] = uploadRes.secure_url;
      registry.usedHashes[sha256] = `${registryKey}#${shot.slot}`;
      regImages.push({
        slot: shot.slot,
        subject: shot.subject,
        prompt: shot.prompt,
        sha256,
        cloudinary_public_id: uploadRes.public_id,
        secure_url: uploadRes.secure_url,
        provider: 'antigravity-image-generator',
        generated_at: new Date().toISOString(),
      });
    }

    // STRICT GUARDRAIL: Update ONLY gallery, NEVER touch image_url!
    const { error: updErr } = await supabase
      .from(item.table)
      .update({ gallery: uploadedUrls })
      .eq('id', dbRow.id);

    if (updErr) {
      throw new Error(`Update failed for ${item.table}/${item.slug}: ${updErr.message}`);
    }

    registry.items[registryKey] = {
      section: item.section,
      slug: item.slug,
      title: item.title,
      coverUrl: dbRow.image_url ?? null,
      replaced: true,
      updatedAt: new Date().toISOString(),
      images: regImages,
    };
    registry.updatedAt = new Date().toISOString();

    fs.mkdirSync(path.dirname(REGISTRY_PATH), { recursive: true });
    fs.writeFileSync(REGISTRY_PATH, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
    if (fs.existsSync(MEDIA_MAP_PATH)) {
      fs.writeFileSync(MEDIA_MAP_PATH, `${JSON.stringify(mediaMap, null, 2)}\n`, 'utf8');
    }

    console.log(`✓ ${item.section}/${item.slug} | 4/4 committed | cover untouched`);
  }
}

main().catch((err) => {
  console.error('[commit-local-gallery] Error:', err);
  process.exit(1);
});

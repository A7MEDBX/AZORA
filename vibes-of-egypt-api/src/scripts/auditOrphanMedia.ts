/**
 * Audited Cloudinary & `public.media_assets` Orphan Media Inspector.
 *
 * Strictly READ-ONLY dry-run by default:
 *   npm run media:audit-orphans
 *
 * Optional explicit remediation flags (NEVER run without reviewing dry-run output):
 *   npm run media:audit-orphans -- --normalize-folders
 *   npm run media:audit-orphans -- --delete --confirm
 */
import { getCloudinary } from '../config/cloudinary';
import { getSupabaseClient } from '../config/supabase';
import { CLOUDINARY_NAMESPACE } from '../validators/admin/upload.admin.validator';

function collectUrls(node: unknown, out: Set<string>): void {
  if (typeof node === 'string') {
    const trimmed = node.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      out.add(trimmed);
    }
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectUrls(item, out);
    return;
  }
  if (node && typeof node === 'object') {
    for (const val of Object.values(node as Record<string, unknown>)) {
      collectUrls(val, out);
    }
  }
}

export function normalizeMediaAssetFolder(rawFolder: string): string {
  const trimmed = rawFolder.trim().replace(/^\/+|\/+$/g, '');
  const withoutNs = trimmed.startsWith(`${CLOUDINARY_NAMESPACE}/`)
    ? trimmed.slice(CLOUDINARY_NAMESPACE.length + 1)
    : trimmed;
  if (withoutNs === 'special-offers') return 'offers';
  return withoutNs || 'general';
}

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const shouldDelete = args.has('--delete') && args.has('--confirm');
  const shouldNormalizeFolders = args.has('--normalize-folders');

  if (args.has('--delete') && !args.has('--confirm')) {
    console.error('Refusing to delete without explicit --confirm flag. Running dry-run instead.');
  }

  const supabase = getSupabaseClient();

  const [
    destRes,
    tourRes,
    pkgRes,
    dayRes,
    cruiseRes,
    expRes,
    offerRes,
    journalRes,
    reviewRes,
    pageRes,
    mediaRes,
  ] = await Promise.all([
    supabase.from('destinations').select('image_url, hero_image_url, gallery'),
    supabase.from('tours').select('image_url, gallery'),
    supabase.from('packages').select('image_url, gallery'),
    supabase.from('package_itinerary_days').select('image_url'),
    supabase.from('cruises').select('image_url, gallery'),
    supabase.from('experiences').select('image_url, gallery'),
    supabase.from('special_offers').select('image_url, gallery, translations'),
    supabase.from('journal_articles').select('image_url, gallery, author_avatar_url, translations'),
    supabase.from('reviews').select('author_avatar_url'),
    supabase.from('site_pages').select('media, content'),
    supabase.from('media_assets').select('id, public_id, secure_url, folder, bytes, format'),
  ]);

  if (mediaRes.error) {
    throw new Error(`Failed reading media_assets: ${mediaRes.error.message}`);
  }

  const referencedUrls = new Set<string>();
  for (const res of [
    destRes,
    tourRes,
    pkgRes,
    dayRes,
    cruiseRes,
    expRes,
    offerRes,
    journalRes,
    reviewRes,
    pageRes,
  ]) {
    if (res.error) {
      throw new Error(`Failed scanning catalog references: ${res.error.message}`);
    }
    collectUrls(res.data ?? [], referencedUrls);
  }

  const rows = (mediaRes.data ?? []) as Array<{
    id: string;
    public_id: string;
    secure_url: string;
    folder: string;
    bytes: number | null;
    format: string | null;
  }>;

  const orphans = rows.filter((row) => !referencedUrls.has(row.secure_url.trim()));
  const folderDriftRows = rows.filter(
    (row) => normalizeMediaAssetFolder(row.folder) !== row.folder
  );

  const totalBytes = rows.reduce((sum, r) => sum + Number(r.bytes ?? 0), 0);
  const orphanBytes = orphans.reduce((sum, r) => sum + Number(r.bytes ?? 0), 0);

  console.log(
    JSON.stringify(
      {
        mode: shouldDelete ? 'DELETE' : 'DRY_RUN',
        totalMediaAssets: rows.length,
        totalMB: Math.round((totalBytes / (1024 * 1024)) * 100) / 100,
        referencedUniqueUrls: referencedUrls.size,
        orphanCount: orphans.length,
        orphanMB: Math.round((orphanBytes / (1024 * 1024)) * 100) / 100,
        folderDriftCount: folderDriftRows.length,
      },
      null,
      2
    )
  );

  if (shouldNormalizeFolders && folderDriftRows.length > 0) {
    let normalized = 0;
    for (const row of folderDriftRows) {
      const nextFolder = normalizeMediaAssetFolder(row.folder);
      const { error } = await supabase
        .from('media_assets')
        .update({ folder: nextFolder })
        .eq('id', row.id);
      if (!error) normalized += 1;
    }
    console.log(`[media:audit] Normalized folder names on ${normalized}/${folderDriftRows.length} rows.`);
  }

  if (shouldDelete && orphans.length > 0) {
    const cloudinary = getCloudinary();
    let deleted = 0;
    for (const orphan of orphans) {
      await cloudinary.uploader.destroy(orphan.public_id, {
        resource_type: 'image',
        invalidate: true,
      });
      await supabase.from('media_assets').delete().eq('id', orphan.id);
      deleted += 1;
    }
    console.log(`[media:audit] Deleted ${deleted} unreferenced Cloudinary assets & media_assets rows.`);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[media:audit] Fatal error:', err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}

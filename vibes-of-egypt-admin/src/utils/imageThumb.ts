/**
 * Optimizes image URLs strictly for rendered <img> preview thumbnails in the Admin Dashboard.
 * Never mutate raw URLs stored in form state or sent back to the API.
 * Note: Intentionally avoids `dpr_auto` because Cloudinary returns `Cache-Control: private` for it.
 */
const CLOUDINARY_UPLOAD_MARKER = '/image/upload/';
const CLOUDINARY_VERSION_SEGMENT = /^v\d+$/;
const CLOUDINARY_TRANSFORM_PREFIX = /^[a-z]{1,3}_[^/]+(?:,[a-z]{1,3}_[^/]+)*$/i;

export function optimizeAdminThumbUrl(
  url: string | undefined | null,
  width = 96,
  height?: number
): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.startsWith('/')) {
    return trimmed;
  }

  const w = Math.max(16, Math.round(width));
  const h = height !== undefined ? Math.max(16, Math.round(height)) : undefined;

  // Cloudinary URLs
  const markerIndex = trimmed.indexOf(CLOUDINARY_UPLOAD_MARKER);
  if (markerIndex !== -1 && trimmed.includes('res.cloudinary.com')) {
    const prefix = trimmed.slice(0, markerIndex + CLOUDINARY_UPLOAD_MARKER.length);
    const remainder = trimmed.slice(markerIndex + CLOUDINARY_UPLOAD_MARKER.length);
    const segments = remainder.split('/');

    // Drop any existing transformation segment(s) before the version or asset path
    while (
      segments.length > 1 &&
      !CLOUDINARY_VERSION_SEGMENT.test(segments[0]) &&
      CLOUDINARY_TRANSFORM_PREFIX.test(segments[0])
    ) {
      segments.shift();
    }

    const transform =
      h !== undefined
        ? `f_auto,q_auto:good,c_fill,g_auto,w_${w},h_${h}`
        : `f_auto,q_auto:good,c_limit,w_${w}`;

    return `${prefix}${transform}/${segments.join('/')}`;
  }

  // Unsplash URLs
  if (trimmed.includes('images.unsplash.com')) {
    try {
      const parsed = new URL(trimmed);
      parsed.searchParams.set('w', String(w));
      if (h !== undefined) {
        parsed.searchParams.set('h', String(h));
      }
      parsed.searchParams.set('q', '75');
      parsed.searchParams.set('fm', 'webp');
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}

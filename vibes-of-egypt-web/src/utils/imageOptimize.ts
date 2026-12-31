export type ImageCropMode = 'limit' | 'fill';
export type ImageQualityPreset = 'auto:good' | 'auto:eco' | 'auto';

export interface OptimizeImageOptions {
  width: number;
  height?: number;
  crop?: ImageCropMode;
  quality?: ImageQualityPreset;
}

export type ImagePreset =
  | 'hero'
  | 'card'
  | 'thumbnail'
  | 'gallery'
  | 'lightbox'
  | 'itinerary';

export interface ResponsiveImageProps {
  src: string;
  srcSet?: string;
  sizes?: string;
}

const CLOUDINARY_UPLOAD_MARKER = '/image/upload/';
const VERSION_SEGMENT_RE = /^v\d+$/;
const TRANSFORM_PREFIX_RE = /^(f_|q_|w_|h_|c_|g_|dpr_|e_|ar_|b_|fl_|t_)/;

function isTransformSegment(segment: string): boolean {
  if (!segment || VERSION_SEGMENT_RE.test(segment)) {
    return false;
  }
  return segment.includes(',') || TRANSFORM_PREFIX_RE.test(segment);
}

function isCloudinaryUrl(url: string): boolean {
  return url.includes('res.cloudinary.com/') && url.includes(CLOUDINARY_UPLOAD_MARKER);
}

function isUnsplashUrl(url: string): boolean {
  return url.includes('images.unsplash.com/');
}

/**
 * Rewrites Cloudinary and Unsplash image URLs with responsive sizing,
 * automatic format negotiation (AVIF/WebP), and balanced compression.
 * Safely strips any existing Cloudinary transformation segment so
 * transforms are never duplicated. Local/data/unknown URLs pass through unchanged.
 */
export function optimizeImageUrl(
  url: string | null | undefined,
  options: OptimizeImageOptions
): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  const width = Math.max(1, Math.round(options.width));
  const height = options.height ? Math.max(1, Math.round(options.height)) : undefined;
  const crop: ImageCropMode = options.crop ?? 'limit';
  const quality: ImageQualityPreset = options.quality ?? 'auto:good';

  if (isCloudinaryUrl(trimmed)) {
    const markerIndex = trimmed.indexOf(CLOUDINARY_UPLOAD_MARKER);
    const prefix = trimmed.slice(0, markerIndex);
    const afterMarker = trimmed.slice(markerIndex + CLOUDINARY_UPLOAD_MARKER.length);

    const slashIdx = afterMarker.indexOf('/');
    const rest =
      slashIdx > 0 && isTransformSegment(afterMarker.slice(0, slashIdx))
        ? afterMarker.slice(slashIdx + 1)
        : afterMarker;

    const sizePart =
      crop === 'fill' && height
        ? `c_fill,g_auto,w_${width},h_${height}`
        : `c_limit,w_${width}`;

    const transform = `f_auto,q_${quality},${sizePart}`;
    return `${prefix}${CLOUDINARY_UPLOAD_MARKER}${transform}/${rest}`;
  }

  if (isUnsplashUrl(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('fm', 'webp');
      parsed.searchParams.set('q', '80');
      parsed.searchParams.set('w', String(width));
      if (height) {
        parsed.searchParams.set('h', String(height));
      } else {
        parsed.searchParams.delete('h');
      }
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}

interface PresetConfig {
  defaultWidth: number;
  widths: number[];
  sizes: string;
  crop: ImageCropMode;
  quality: ImageQualityPreset;
}

const PRESET_CONFIGS: Record<ImagePreset, PresetConfig> = {
  hero: {
    defaultWidth: 1280,
    widths: [480, 768, 1280, 1440],
    sizes: '100vw',
    crop: 'limit',
    quality: 'auto:good',
  },
  card: {
    defaultWidth: 640,
    widths: [320, 400, 480, 640, 800],
    sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    crop: 'limit',
    quality: 'auto:good',
  },
  thumbnail: {
    defaultWidth: 240,
    widths: [160, 320],
    sizes: '160px',
    crop: 'limit',
    quality: 'auto:good',
  },
  gallery: {
    defaultWidth: 640,
    widths: [400, 640, 800],
    sizes: '(max-width: 768px) 50vw, 33vw',
    crop: 'limit',
    quality: 'auto:good',
  },
  lightbox: {
    defaultWidth: 1440,
    widths: [1024, 1440],
    sizes: '90vw',
    crop: 'limit',
    quality: 'auto:good',
  },
  itinerary: {
    defaultWidth: 760,
    widths: [480, 760, 1024],
    sizes: '(max-width: 768px) 100vw, 760px',
    crop: 'limit',
    quality: 'auto:good',
  },
};

/**
 * Returns optimized `{ src, srcSet, sizes }` attributes for an `<img>` tag
 * matching a UI layout preset. Only attaches `srcSet`/`sizes` for CDN URLs
 * (Cloudinary / Unsplash) that support dynamic resizing.
 */
export function buildResponsiveImageProps(
  url: string | null | undefined,
  preset: ImagePreset
): ResponsiveImageProps {
  if (!url) return { src: '' };
  const trimmed = url.trim();
  if (!trimmed) return { src: '' };

  const cfg = PRESET_CONFIGS[preset];
  const supportsSrcSet = isCloudinaryUrl(trimmed) || isUnsplashUrl(trimmed);

  const src = optimizeImageUrl(trimmed, {
    width: cfg.defaultWidth,
    crop: cfg.crop,
    quality: cfg.quality,
  });

  if (!supportsSrcSet) {
    return { src };
  }

  const srcSet = cfg.widths
    .map(
      (w) =>
        `${optimizeImageUrl(trimmed, {
          width: w,
          crop: cfg.crop,
          quality: cfg.quality,
        })} ${w}w`
    )
    .join(', ');

  return {
    src,
    srcSet,
    sizes: cfg.sizes,
  };
}

import { describe, expect, it } from 'vitest';
import { buildResponsiveImageProps, optimizeImageUrl } from '../src/utils/imageOptimize';

describe('Cloudinary & Unsplash Image Optimization (src/utils/imageOptimize.ts)', () => {
  const rawCloudinary =
    'https://res.cloudinary.com/dvqqyden/image/upload/v1797249376/vibes-of-egypt/destinations/luxor-cover.jpg';
  const preTransformedCloudinary =
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1920,h_1080,c_fill,g_auto/v1797242167/vibes-of-egypt/page-covers/tours.jpg';
  const unsplashUrl =
    'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1920&q=85&fm=webp';

  it('injects balanced f_auto,q_auto:good,c_limit transforms without dpr_auto on raw Cloudinary URLs', () => {
    const out = optimizeImageUrl(rawCloudinary, { width: 640 });
    expect(out).toBe(
      'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:good,c_limit,w_640/v1797249376/vibes-of-egypt/destinations/luxor-cover.jpg'
    );
    expect(out).not.toContain('dpr_auto');
  });

  it('replaces existing Cloudinary transforms instead of duplicating them', () => {
    const out = optimizeImageUrl(preTransformedCloudinary, {
      width: 1440,
      height: 810,
      crop: 'fill',
      quality: 'auto:good',
    });
    expect(out).toBe(
      'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:good,c_fill,g_auto,w_1440,h_810/v1797242167/vibes-of-egypt/page-covers/tours.jpg'
    );
    expect(out.match(/f_auto/g)?.length).toBe(1);
    expect(out).not.toContain('q_auto:best');
    expect(out).not.toContain('dpr_auto');
  });

  it('rewrites Unsplash URLs cleanly to responsive WebP', () => {
    const out = optimizeImageUrl(unsplashUrl, { width: 640 });
    expect(out).toContain('w=640');
    expect(out).toContain('q=80');
    expect(out).toContain('fm=webp');
    expect(out).toContain('auto=format');
    expect(out).toContain('fit=crop');
  });

  it('passes through empty, local, data, and unknown URLs unchanged', () => {
    expect(optimizeImageUrl('', { width: 640 })).toBe('');
    expect(optimizeImageUrl(null, { width: 640 })).toBe('');
    expect(optimizeImageUrl('/images/local.png', { width: 640 })).toBe('/images/local.png');
    expect(optimizeImageUrl('data:image/png;base64,abc', { width: 640 })).toBe(
      'data:image/png;base64,abc'
    );
    expect(optimizeImageUrl('https://example.com/photo.jpg', { width: 640 })).toBe(
      'https://example.com/photo.jpg'
    );
  });

  it('builds srcSet and sizes only for resizable CDN URLs', () => {
    const card = buildResponsiveImageProps(rawCloudinary, 'card');
    expect(card.src).toContain('c_limit,w_640');
    expect(card.srcSet).toContain('w_400');
    expect(card.srcSet).toContain('w_640');
    expect(card.srcSet).toContain('w_800');
    expect(card.sizes).toBe('(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw');

    const local = buildResponsiveImageProps('/assets/banner.jpg', 'hero');
    expect(local).toEqual({ src: '/assets/banner.jpg' });

    const hero = buildResponsiveImageProps(rawCloudinary, 'hero');
    expect(hero.src).toContain('c_limit,w_1280');
    expect(hero.srcSet).toContain('w_768');
    expect(hero.srcSet).toContain('w_1280');
    expect(hero.srcSet).toContain('w_1440');
    expect(hero.srcSet).not.toContain('w_1600');
  });
});

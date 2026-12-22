import { describe, expect, it } from 'vitest';
import { optimizeAdminThumbUrl } from '../src/utils/imageThumb';

describe('optimizeAdminThumbUrl', () => {
  it('optimizes raw Cloudinary URLs with c_fill and never includes dpr_auto', () => {
    const raw =
      'https://res.cloudinary.com/demo/image/upload/v1700000000/vibes-of-egypt/tours/giza.jpg';
    const result = optimizeAdminThumbUrl(raw, 96, 96);
    expect(result).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto:good,c_fill,g_auto,w_96,h_96/v1700000000/vibes-of-egypt/tours/giza.jpg'
    );
    expect(result).not.toContain('dpr_auto');
  });

  it('replaces existing Cloudinary transforms instead of stacking them', () => {
    const raw =
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,dpr_auto,w_1600/v1700000000/vibes-of-egypt/tours/luxor.jpg';
    const result = optimizeAdminThumbUrl(raw, 160, 112);
    expect(result).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto:good,c_fill,g_auto,w_160,h_112/v1700000000/vibes-of-egypt/tours/luxor.jpg'
    );
    expect(result).not.toContain('dpr_auto');
  });

  it('uses c_limit when height is omitted', () => {
    const raw =
      'https://res.cloudinary.com/demo/image/upload/v1700000000/vibes-of-egypt/tours/aswan.jpg';
    expect(optimizeAdminThumbUrl(raw, 240)).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto:good,c_limit,w_240/v1700000000/vibes-of-egypt/tours/aswan.jpg'
    );
  });

  it('optimizes Unsplash URLs with webp and dimensions', () => {
    const raw = 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&w=2000';
    const parsed = new URL(optimizeAdminThumbUrl(raw, 96, 96));
    expect(parsed.searchParams.get('w')).toBe('96');
    expect(parsed.searchParams.get('h')).toBe('96');
    expect(parsed.searchParams.get('fm')).toBe('webp');
    expect(parsed.searchParams.get('q')).toBe('75');
    expect(parsed.searchParams.get('fit')).toBe('crop');
  });

  it('passes through local, data, blob, and empty URLs unchanged', () => {
    expect(optimizeAdminThumbUrl('')).toBe('');
    expect(optimizeAdminThumbUrl('/assets/placeholder.jpg')).toBe('/assets/placeholder.jpg');
    expect(optimizeAdminThumbUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
    expect(optimizeAdminThumbUrl('blob:http://localhost/123')).toBe('blob:http://localhost/123');
  });
});

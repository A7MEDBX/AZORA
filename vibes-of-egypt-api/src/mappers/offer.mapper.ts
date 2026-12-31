import type { SpecialOfferDto, TranslationsMap } from '../types/catalog';
import type { SpecialOfferRow } from '../types/database';

function extractOfferGalleryAndTranslations(row: SpecialOfferRow): {
  gallery: string[];
  translations: TranslationsMap;
} {
  const rawTranslations = (row.translations ?? {}) as Record<string, unknown>;
  const legacyGallery = Array.isArray(rawTranslations._gallery)
    ? rawTranslations._gallery.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    : [];

  const gallery =
    Array.isArray(row.gallery) && row.gallery.length > 0 ? row.gallery : legacyGallery;

  const cleanTranslations: TranslationsMap = {};
  for (const [k, v] of Object.entries(rawTranslations)) {
    if (k === '_gallery') continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      cleanTranslations[k] = v as Record<string, unknown>;
    }
  }

  return { gallery, translations: cleanTranslations };
}

export function mapSpecialOffer(row: SpecialOfferRow): SpecialOfferDto {
  const { gallery, translations } = extractOfferGalleryAndTranslations(row);

  return {
    id: row.id,
    offerSlug: row.slug,
    title: row.title,
    discount: row.discount_label,
    description: row.description,
    originalPrice: Number(row.original_price),
    discountedPrice: Number(row.discounted_price),
    validity: row.validity_label ?? '',
    image: row.image_url,
    gallery,
    category: row.category,
    badge: row.badge ?? '',
    slug: row.target_slug,
    targetType: row.target_type,
    ...(row.starts_at ? { startsAt: row.starts_at } : {}),
    ...(row.ends_at ? { endsAt: row.ends_at } : {}),
    translations,
  };
}

import type { SupportedLanguage } from '../config/languages';
import type { TranslationsMap } from '../types/catalog';

export const DESTINATION_BASE_COLS =
  'id, slug, name, arabic_name, tagline, category, image_url, hero_image_url, starting_price, short_description, description, highlights, gallery, best_time_to_visit, practical_info, is_featured, is_published, sort_order, created_at, updated_at';

export const DESTINATION_SUMMARY_BASE_COLS = 'id, slug, name, category, image_url';

export const TOUR_BASE_COLS =
  'id, destination_id, slug, title, subheadline, category, city, duration, price, rating, reviews_count, badge, image_url, gallery, overview, description, highlights, included, excluded, itinerary, inquiry_info, is_featured, is_published, sort_order, created_at, updated_at';

export const PACKAGE_BASE_COLS =
  'id, slug, title, category, duration, duration_days, duration_nights, price, rating, reviews_count, badge, image_url, gallery, route, hotels, overview, description, highlights, accommodation, inclusions, exclusions, is_featured, is_published, sort_order, created_at, updated_at';

export const PACKAGE_ITINERARY_DAY_BASE_COLS =
  'id, package_id, destination_id, day_number, title, description, meals, accommodation, image_url, created_at';

export const CRUISE_BASE_COLS =
  'id, slug, title, profile_name, profile_title, cruise_type, vessel_type, route, capacity, duration, duration_nights, price, rating, reviews_count, badge, image_url, gallery, lead, description, highlights, cabins, amenities, ship_info, itinerary, is_featured, is_published, sort_order, created_at, updated_at';

export const EXPERIENCE_BASE_COLS =
  'id, destination_id, slug, title, location, category, duration, price, rating, reviews_count, badge, image_url, gallery, description, highlights, practical_info, inquiry_cta, is_featured, is_published, sort_order, created_at, updated_at';

export const OFFER_BASE_COLS =
  'id, slug, title, discount_label, description, original_price, discounted_price, validity_label, image_url, gallery, category, badge, target_type, target_slug, starts_at, ends_at, is_active, sort_order, created_at, updated_at';

export const JOURNAL_BASE_COLS =
  'id, slug, title, excerpt, image_url, gallery, category, read_time, published_date, author_name, author_role, author_avatar_url, content, tags, is_featured, is_published, created_at, updated_at';

// Lightweight search-card projections: omit detail-only blobs (gallery, itinerary,
// full article content, practical_info, ship_info, inclusions/exclusions) and nested joins.
export const DESTINATION_SEARCH_COLS =
  'id, slug, name, arabic_name, tagline, category, image_url, hero_image_url, starting_price, short_description, best_time_to_visit, is_featured, is_published, sort_order, created_at, updated_at';

export const TOUR_SEARCH_COLS =
  'id, destination_id, slug, title, subheadline, category, city, duration, price, rating, reviews_count, badge, image_url, overview, is_featured, is_published, sort_order, created_at, updated_at';

export const PACKAGE_SEARCH_COLS =
  'id, slug, title, category, duration, duration_days, duration_nights, price, rating, reviews_count, badge, image_url, route, overview, is_featured, is_published, sort_order, created_at, updated_at';

export const CRUISE_SEARCH_COLS =
  'id, slug, title, cruise_type, vessel_type, route, capacity, duration, duration_nights, price, rating, reviews_count, badge, image_url, lead, is_featured, is_published, sort_order, created_at, updated_at';

export const EXPERIENCE_SEARCH_COLS =
  'id, destination_id, slug, title, location, category, duration, price, rating, reviews_count, badge, image_url, is_featured, is_published, sort_order, created_at, updated_at';

export const JOURNAL_SEARCH_COLS =
  'id, slug, title, excerpt, image_url, category, read_time, published_date, author_name, author_role, is_featured, is_published, created_at, updated_at';

/**
 * Returns the PostgREST JSONB projection fragment for `translations`:
 * - When `slim` is false: returns `'translations'` (all languages — backwards compatible).
 * - When `slim` is true and `lang === 'en'`: returns `''` (fetches 0 translation bytes from Postgres).
 * - When `slim` is true and `lang !== 'en'`: returns `'translations_lang:translations-><lang>'`
 *   so Postgres extracts only the single requested language key before sending over the WAN.
 */
export function translationSelectFragment(lang: SupportedLanguage, slim: boolean): string {
  if (!slim) return 'translations';
  if (lang === 'en') return '';
  return `translations_lang:translations->${lang}`;
}

export function joinCols(baseCols: string, ...extras: Array<string | undefined | null>): string {
  return [baseCols, ...extras]
    .map((part) => (part ?? '').trim())
    .filter(Boolean)
    .join(', ');
}

function normalizeTranslationsField(
  obj: Record<string, unknown>,
  lang: SupportedLanguage,
  slim: boolean
): void {
  if (!slim) return;

  const hasExistingTranslations =
    obj.translations &&
    typeof obj.translations === 'object' &&
    Object.keys(obj.translations as Record<string, unknown>).length > 0;

  if (hasExistingTranslations) {
    delete obj.translations_lang;
    return;
  }

  const projected = obj.translations_lang;
  delete obj.translations_lang;

  if (
    lang !== 'en' &&
    projected &&
    typeof projected === 'object' &&
    !Array.isArray(projected) &&
    Object.keys(projected as Record<string, unknown>).length > 0
  ) {
    obj.translations = { [lang]: projected } as TranslationsMap;
  } else {
    obj.translations = {} as TranslationsMap;
  }
}

/**
 * Normalizes a PostgREST row (and its nested `destination`, `package_destinations`,
 * and `package_itinerary_days` relations) after single-language JSONB projection.
 */
export function normalizeProjectedRow<T>(row: T, lang: SupportedLanguage, slim: boolean): T {
  if (!slim || !row || typeof row !== 'object') {
    return row;
  }

  if (Array.isArray(row)) {
    return row.map((el) => normalizeProjectedRow(el, lang, slim)) as unknown as T;
  }

  const cloned: Record<string, unknown> = { ...(row as Record<string, unknown>) };
  normalizeTranslationsField(cloned, lang, slim);

  if (cloned.destination && typeof cloned.destination === 'object') {
    cloned.destination = normalizeProjectedRow(cloned.destination, lang, slim);
  }

  if (Array.isArray(cloned.package_destinations)) {
    cloned.package_destinations = cloned.package_destinations.map((pd) => {
      if (!pd || typeof pd !== 'object') return pd;
      const pdCopy: Record<string, unknown> = { ...(pd as Record<string, unknown>) };
      if (pdCopy.destination && typeof pdCopy.destination === 'object') {
        pdCopy.destination = normalizeProjectedRow(pdCopy.destination, lang, slim);
      }
      return pdCopy;
    });
  }

  if (Array.isArray(cloned.package_itinerary_days)) {
    cloned.package_itinerary_days = cloned.package_itinerary_days.map((day) =>
      normalizeProjectedRow(day, lang, slim)
    );
  }

  return cloned as T;
}

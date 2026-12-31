import { DEFAULT_LANGUAGE, type SupportedLanguage } from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapSpecialOffer } from '../mappers/offer.mapper';
import { AppError } from '../types/api';
import type { SpecialOfferDto, TranslationsMap } from '../types/catalog';
import type { SpecialOfferRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import {
  OFFER_BASE_COLS,
  joinCols,
  normalizeProjectedRow,
  translationSelectFragment,
} from '../utils/supabaseSelect';
import { ensureRowsTranslatedForLang } from './translation.service';

export interface CatalogReadOptions {
  slimTranslations?: boolean;
}

export async function listActiveSpecialOffers(
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<SpecialOfferDto[]> {
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';
  const selectCols = joinCols(OFFER_BASE_COLS, translationSelectFragment(lang, slim));

  const cachedRows = await cachedCatalogQuery(`offers:active:${cacheScope}`, async () => {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('special_offers')
      .select(selectCols)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(`Failed to fetch special offers: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    return ((data ?? []) as unknown as SpecialOfferRow[]).map((row) =>
      normalizeProjectedRow(row, lang, slim)
    );
  });

  // Evaluate start/end time window against live Date.now() outside cache loader so expired
  // offers stop applying immediately even within the SWR stale window.
  const nowMs = Date.now();
  const activeRows = cachedRows.filter((offer) => {
    if (offer.starts_at && new Date(offer.starts_at).getTime() > nowMs) {
      return false;
    }
    if (offer.ends_at && new Date(offer.ends_at).getTime() <= nowMs) {
      return false;
    }
    return true;
  });

  if (lang !== DEFAULT_LANGUAGE) {
    void ensureRowsTranslatedForLang('special_offers', activeRows, lang, { nonBlocking: true });
  }

  const mapped = activeRows.map(mapSpecialOffer);
  return slim ? mapped.map((item) => slimTranslationsForLang(item, lang)) : mapped;
}

export async function getActiveOffersMap(
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<Map<string, SpecialOfferDto>> {
  const offers = await listActiveSpecialOffers(lang, options);
  const map = new Map<string, SpecialOfferDto>();
  for (const offer of offers) {
    const key = `${offer.targetType}:${offer.slug.toLowerCase()}`;
    const existing = map.get(key);
    if (!existing || offer.discountedPrice < existing.discountedPrice) {
      map.set(key, offer);
    }
  }
  return map;
}

export function applyActiveOffer<
  T extends { slug: string; price: number; translations?: TranslationsMap }
>(
  item: T,
  targetType: SpecialOfferDto['targetType'],
  offersMap: Map<string, SpecialOfferDto>
): T & { originalPrice?: number; discount?: string; offerSlug?: string } {
  const offer = offersMap.get(`${targetType}:${item.slug.toLowerCase()}`);
  if (!offer) return item;

  const baseOriginal = Math.max(offer.originalPrice, item.price);
  const discounted = offer.discountedPrice;

  if (discounted >= baseOriginal) {
    return item;
  }

  const computedDiscount =
    offer.discount?.trim() ||
    `${Math.round(((baseOriginal - discounted) / baseOriginal) * 100)}% Off`;

  // Propagate localized offer discount labels into item.translations[lang].discount
  let mergedTranslations = item.translations;
  if (offer.translations && Object.keys(offer.translations).length > 0) {
    mergedTranslations = { ...(item.translations ?? {}) };
    for (const [langCode, fields] of Object.entries(offer.translations)) {
      const offerDiscount = fields?.discount;
      if (typeof offerDiscount === 'string' && offerDiscount.trim().length > 0) {
        mergedTranslations[langCode] = {
          ...(mergedTranslations[langCode] ?? {}),
          discount: offerDiscount.trim(),
        };
      }
    }
  }

  return {
    ...item,
    ...(mergedTranslations ? { translations: mergedTranslations } : {}),
    price: discounted,
    originalPrice: baseOriginal,
    discount: computedDiscount,
    offerSlug: offer.offerSlug,
  };
}

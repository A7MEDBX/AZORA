import { DEFAULT_LANGUAGE, type SupportedLanguage } from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapSpecialOffer } from '../mappers/offer.mapper';
import { AppError } from '../types/api';
import type { SpecialOfferDto, TranslationsMap } from '../types/catalog';
import type { SpecialOfferRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listActiveSpecialOffers(
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<SpecialOfferDto[]> {
  return cachedCatalogQuery(`offers:active:${lang}`, async () => {
    const supabase = getSupabaseClient();
    const nowMs = Date.now();

    const { data, error } = await supabase
      .from('special_offers')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(`Failed to fetch special offers: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    const activeRows = ((data ?? []) as SpecialOfferRow[]).filter((offer) => {
      if (offer.starts_at && new Date(offer.starts_at).getTime() > nowMs) {
        return false;
      }
      if (offer.ends_at && new Date(offer.ends_at).getTime() <= nowMs) {
        return false;
      }
      return true;
    });

    await ensureRowsTranslatedForLang('special_offers', activeRows, lang);

    return activeRows.map(mapSpecialOffer);
  });
}

export async function getActiveOffersMap(
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<Map<string, SpecialOfferDto>> {
  const offers = await listActiveSpecialOffers(lang);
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

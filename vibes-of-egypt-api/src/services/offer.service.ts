import { getSupabaseClient } from '../config/supabase';
import { mapSpecialOffer } from '../mappers/offer.mapper';
import { AppError } from '../types/api';
import type { SpecialOfferDto } from '../types/catalog';
import type { SpecialOfferRow } from '../types/database';

const OFFERS_CACHE_TTL_MS = 30_000;
let cachedOffers: { data: SpecialOfferDto[]; expiresAt: number } | null = null;
let inFlightOffers: Promise<SpecialOfferDto[]> | null = null;

export function invalidateActiveOffersCache(): void {
  cachedOffers = null;
  inFlightOffers = null;
}

export async function listActiveSpecialOffers(): Promise<SpecialOfferDto[]> {
  const nowMs = Date.now();
  if (cachedOffers && cachedOffers.expiresAt > nowMs) {
    return cachedOffers.data;
  }

  if (inFlightOffers) {
    return inFlightOffers;
  }

  const supabase = getSupabaseClient();
  inFlightOffers = (async () => {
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

    const mapped = activeRows.map(mapSpecialOffer);
    cachedOffers = { data: mapped, expiresAt: Date.now() + OFFERS_CACHE_TTL_MS };
    return mapped;
  })();

  try {
    return await inFlightOffers;
  } finally {
    inFlightOffers = null;
  }
}

export async function getActiveOffersMap(): Promise<Map<string, SpecialOfferDto>> {
  const offers = await listActiveSpecialOffers();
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

export function applyActiveOffer<T extends { slug: string; price: number }>(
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

  return {
    ...item,
    price: discounted,
    originalPrice: baseOriginal,
    discount: computedDiscount,
    offerSlug: offer.offerSlug,
  };
}

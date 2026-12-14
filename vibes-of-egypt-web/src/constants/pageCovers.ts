/**
 * Central registry of dedicated, non-repeating, 16:9 widescreen (1920x1080)
 * cinematic cover banners for every inner page on Vibes of Egypt.
 *
 * Every asset is hosted on our Cloudinary cloud under `vibes-of-egypt/page-covers/`
 * with `f_auto,q_auto:best,w_1920,h_1080,c_fill,g_auto` delivery optimization.
 */

export interface PageCoverConfig {
  url: string;
  alt: string;
  objectPosition?: string;
}

const CLD_COVER_BASE =
  'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:best,w_1920,h_1080,c_fill,g_auto';

export const PAGE_COVERS = {
  destinations: {
    url: `${CLD_COVER_BASE}/v1797242163/vibes-of-egypt/page-covers/destinations.jpg`,
    alt: 'Golden-hour aerial panorama of the Nile Valley winding past ancient sandstone temples and lush palm banks',
    objectPosition: 'center 42%',
  },
  tours: {
    url: `${CLD_COVER_BASE}/v1797242167/vibes-of-egypt/page-covers/tours.jpg`,
    alt: 'Wide-angle morning view of the Great Pyramids of Giza and the Great Sphinx under a clear desert sky',
    objectPosition: 'center 44%',
  },
  packages: {
    url: `${CLD_COVER_BASE}/v1797242184/vibes-of-egypt/page-covers/packages.jpg`,
    alt: 'Monumental rock-cut temple facade of Abu Simbel bathed in warm Egyptian sunlight',
    objectPosition: 'center 40%',
  },
  nileCruises: {
    url: `${CLD_COVER_BASE}/v1797242187/vibes-of-egypt/page-covers/nile-cruises.jpg`,
    alt: 'Traditional white-sailed boats gliding across golden reflective Nile waters at sunset',
    objectPosition: 'center 48%',
  },
  experiences: {
    url: `${CLD_COVER_BASE}/v1797242201/vibes-of-egypt/page-covers/experiences.jpg`,
    alt: 'Sunrise hot air balloon rising across an amber morning sky over Luxor',
    objectPosition: 'center 42%',
  },
  specialOffers: {
    url: `${CLD_COVER_BASE}/v1797242225/vibes-of-egypt/page-covers/special-offers.jpg`,
    alt: 'Luxury twilight sandstone terrace with glowing Egyptian lanterns overlooking the Nile in Aswan',
    objectPosition: 'center 48%',
  },
  journal: {
    url: `${CLD_COVER_BASE}/v1797242230/vibes-of-egypt/page-covers/journal.jpg`,
    alt: 'Historic Cairo minarets and skyline silhouetted against a blazing amber dusk sky',
    objectPosition: 'center 46%',
  },
  planYourTrip: {
    url: `${CLD_COVER_BASE}/v1797242247/vibes-of-egypt/page-covers/plan-your-trip.jpg`,
    alt: 'Panoramic twilight vista of Egypt White Desert chalk rock formations beneath emerging stars',
    objectPosition: 'center 48%',
  },
  about: {
    url: `${CLD_COVER_BASE}/v1797242248/vibes-of-egypt/page-covers/about.jpg`,
    alt: 'Sunlit panoramic view of Philae Temple rising from the waters of Agilkia Island in Aswan',
    objectPosition: 'center 44%',
  },
  contact: {
    url: `${CLD_COVER_BASE}/v1797242262/vibes-of-egypt/page-covers/contact.jpg`,
    alt: 'Warm golden sunset over traditional white-sailed feluccas moored along the Nile in Aswan',
    objectPosition: 'center 46%',
  },
  filter: {
    url: `${CLD_COVER_BASE}/v1797242282/vibes-of-egypt/page-covers/filter.jpg`,
    alt: 'Wide sunlit panorama of the ancient Avenue of Sphinxes lined with date palms in Luxor',
    objectPosition: 'center 44%',
  },
  search: {
    url: `${CLD_COVER_BASE}/v1797242288/vibes-of-egypt/page-covers/search.jpg`,
    alt: 'Golden-hour panorama of Kom Ombo Temple overlooking a glowing bend of the Nile River',
    objectPosition: 'center 44%',
  },
  travelTips: {
    url: `${CLD_COVER_BASE}/v1797242293/vibes-of-egypt/page-covers/travel-tips.jpg`,
    alt: 'Turquoise Red Sea bay and golden shoreline framed by dramatic desert mountains',
    objectPosition: 'center 46%',
  },
  faq: {
    url: `${CLD_COVER_BASE}/v1797242295/vibes-of-egypt/page-covers/faq.jpg`,
    alt: 'Citadel of Saladin and the alabaster domes of the Mosque of Muhammad Ali in Cairo',
    objectPosition: 'center 38%',
  },
  privacyPolicy: {
    url: `${CLD_COVER_BASE}/v1797242308/vibes-of-egypt/page-covers/privacy-policy.jpg`,
    alt: 'Ancient Step Pyramid of Djoser rising over the desert sands of Saqqara',
    objectPosition: 'center 44%',
  },
  termsAndConditions: {
    url: `${CLD_COVER_BASE}/v1797242329/vibes-of-egypt/page-covers/terms-and-conditions.jpg`,
    alt: 'Sunlit turquoise mineral salt lake of Siwa Oasis in Egypt Western Desert',
    objectPosition: 'center 48%',
  },
  cancellationPolicy: {
    url: `${CLD_COVER_BASE}/v1797242342/vibes-of-egypt/page-covers/cancellation-policy.jpg`,
    alt: 'Citadel of Qaitbay overlooking the Mediterranean coast of Alexandria',
    objectPosition: 'center 42%',
  },
} as const satisfies Record<string, PageCoverConfig>;

/**
 * Enhances a Cloudinary image URL with `f_auto,q_auto:best,w_1920,h_1080,c_fill,g_auto`
 * for ultra-crisp full-bleed widescreen hero delivery while leaving non-Cloudinary URLs
 * or already-transformed URLs untouched.
 */
export function optimizeHeroImageUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed.includes('res.cloudinary.com/') || trimmed.includes('/upload/f_auto')) {
    return trimmed;
  }
  return trimmed.replace(
    '/image/upload/',
    '/image/upload/f_auto,q_auto:best,w_1920,h_1080,c_fill,g_auto/'
  );
}

let preloaded = false;

/**
 * Lightweight background preloader triggered once after initial page idle
 * to pre-warm the browser cache for all static inner-page covers so route
 * transitions display the new cover immediately (0ms wait).
 */
export function preloadPageCovers(): () => void {
  if (preloaded || typeof window === 'undefined' || typeof Image === 'undefined') {
    return () => {};
  }

  let cancelled = false;

  const warmCache = () => {
    if (cancelled || preloaded) return;
    preloaded = true;
    const urls = Object.values(PAGE_COVERS).map((cover) => cover.url);
    urls.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    });
  };

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };

  if (typeof win.requestIdleCallback === 'function') {
    const idleId = win.requestIdleCallback(warmCache, { timeout: 2200 });
    return () => {
      cancelled = true;
      win.cancelIdleCallback?.(idleId);
    };
  }

  const timerId = window.setTimeout(warmCache, 1200);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}

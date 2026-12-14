import type { UploadFolder } from '../../validators/admin/upload.admin.validator';

export interface RawBenchmarkItem {
  source: 'oxenofegypttours.com' | 'egyptratrips.com';
  url: string;
  category: string;
  title: string;
  snippet: string;
  durationHint?: string;
  priceHintUsd?: number;
}

export interface RawExtractedDataset {
  extractedAt: string;
  sourcesAttempted: string[];
  sourcesSucceeded: string[];
  notes: string[];
  items: RawBenchmarkItem[];
}

export interface MediaSlotSpec {
  key: string;
  folder: UploadFolder;
  region: string;
  subject: string;
  /** Ordered Wikimedia Commons search queries targeting exact real-world Egypt landmarks */
  searchQueries: string[];
  /** Optional keywords that MUST NOT appear in filename/title (maps, diagrams, old prints) */
  excludeTerms?: string[];
  /** Optional direct verified open-license fallback URLs (never competitor or watermarked) */
  fallbackUrls?: string[];
}

export interface CloudinaryMediaEntry {
  key: string;
  folder: UploadFolder;
  region: string;
  subject: string;
  sourceUrl: string;
  publicId: string;
  secureUrl: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  syncedAt: string;
}

export type CloudinaryMediaMap = Record<string, CloudinaryMediaEntry>;

export interface CuratedDestination {
  slug: string;
  name: string;
  arabicName: string;
  tagline: string;
  category: string;
  coverPhotoKey: string;
  heroPhotoKey: string;
  galleryPhotoKeys: string[];
  startingPrice: number;
  shortDescription: string;
  description: string;
  highlights: string[];
  bestTimeToVisit: string;
  practicalInfo: {
    bestSeason: string;
    currency: string;
    climate: string;
    airport: string;
    recommendedStay: string;
    localTips: string[];
  };
  translations: Record<string, Record<string, unknown>>;
  featured: boolean;
  displayOrder: number;
}

export interface CuratedTour {
  destinationSlug: string;
  slug: string;
  title: string;
  subheadline: string;
  category: string;
  city: string;
  duration: string;
  price: number;
  rating: number;
  reviewsCount: number;
  badge?: string | null;
  coverPhotoKey: string;
  galleryPhotoKeys: string[];
  overview: string;
  description: string;
  highlights: string[];
  included: string[];
  excluded: string[];
  itinerary: {
    day?: number;
    title: string;
    desc: string;
    duration?: string;
    activity?: string;
  }[];
  inquiryInfo: string;
  translations: Record<string, Record<string, unknown>>;
  featured: boolean;
  displayOrder: number;
}

export interface CuratedPackageDay {
  dayNumber: number;
  title: string;
  description: string;
  destinationSlug: string;
  photoKey: string;
  meals: string;
  overnightLocation: string;
  accommodation: string;
  translations: Record<string, Record<string, unknown>>;
}

export interface CuratedPackage {
  slug: string;
  title: string;
  category: string;
  duration: string;
  durationDays: number;
  durationNights: number;
  price: number;
  rating: number;
  reviewsCount: number;
  badge?: string | null;
  coverPhotoKey: string;
  galleryPhotoKeys: string[];
  route: string;
  hotels: string;
  overview: string;
  description: string;
  highlights: string[];
  accommodation: string;
  inclusions: string[];
  exclusions: string[];
  destinationSlugs: string[];
  itineraryDays: CuratedPackageDay[];
  translations: Record<string, Record<string, unknown>>;
  featured: boolean;
  displayOrder: number;
}

export interface CuratedCruise {
  slug: string;
  title: string;
  profileName: string;
  profileTitle: string;
  cruiseType: string;
  vesselType: string;
  route: string;
  capacity: string;
  duration: string;
  durationNights: number;
  price: number;
  rating: number;
  reviewsCount: number;
  badge?: string | null;
  coverPhotoKey: string;
  galleryPhotoKeys: string[];
  lead: string;
  description: string;
  highlights: string[];
  cabins: string;
  amenities: string[];
  shipInfo: {
    yearBuilt: string;
    length: string;
    decks: number;
    cabinsCount: number;
    dining: string;
    crewRatio: string;
  };
  itinerary: {
    day: number;
    port: string;
    activity: string;
    desc: string;
  }[];
  translations: Record<string, Record<string, unknown>>;
  featured: boolean;
  displayOrder: number;
}

export interface CuratedExperience {
  destinationSlug: string;
  slug: string;
  title: string;
  location: string;
  category: string;
  duration: string;
  price: number;
  rating: number;
  reviewsCount: number;
  badge?: string | null;
  coverPhotoKey: string;
  galleryPhotoKeys: string[];
  description: string;
  highlights: string[];
  practicalInfo: {
    timing: string;
    dressCode: string;
    physicalLevel: string;
    included: string[];
  };
  inquiryCta: string;
  translations: Record<string, Record<string, unknown>>;
  featured: boolean;
  displayOrder: number;
}

export interface CuratedOffer {
  slug: string;
  title: string;
  discount: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  validity: string;
  coverPhotoKey: string;
  category: string;
  badge?: string | null;
  targetType: 'tour' | 'package' | 'cruise' | 'experience';
  targetSlug: string;
  startsAt: string;
  endsAt: string;
  translations: Record<string, Record<string, unknown>>;
  isActive: boolean;
  displayOrder: number;
}

export interface CuratedJournalArticle {
  slug: string;
  title: string;
  excerpt: string;
  coverPhotoKey: string;
  category: string;
  readTime: string;
  publishedAt: string;
  author: string;
  authorRole: string;
  content: string[];
  tags: string[];
  translations: Record<string, Record<string, unknown>>;
  featured: boolean;
}

export interface CuratedCatalogPayload {
  generatedAt: string;
  brand: 'Vibes of Egypt';
  destinations: CuratedDestination[];
  tours: CuratedTour[];
  packages: CuratedPackage[];
  cruises: CuratedCruise[];
  experiences: CuratedExperience[];
  specialOffers: CuratedOffer[];
  journalArticles: CuratedJournalArticle[];
}

import type { SupportedLanguage } from '@/config/languages';
export type { SupportedLanguage };

export type TranslationsMap = Record<string, Record<string, unknown>>;

export interface PracticalInfo {
  bestSeason?: string;
  currency?: string;
  climate?: string;
  airport?: string;
  recommendedStay?: string;
  localTips?: string[];
}

export interface DestinationSummary {
  id: string;
  slug: string;
  name: string;
  category?: string;
  image?: string;
  translations?: TranslationsMap;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  arabicName?: string;
  tagline: string;
  category: string;
  image: string;
  heroImage: string;
  tourCount: number;
  startingPrice: number;
  shortDescription?: string;
  description: string;
  highlights: string[];
  gallery: string[];
  bestTimeToVisit: string;
  practicalInfo?: PracticalInfo;
  translations?: TranslationsMap;
  featured?: boolean;
  tours?: Tour[];
  packages?: PackageTour[];
  experiences?: Experience[];
}

export interface TourItineraryDay {
  day?: number;
  title: string;
  desc: string;
  duration?: string;
  activity?: string;
}

export interface Tour {
  id: string;
  slug: string;
  title: string;
  subheadline?: string;
  category: string;
  city?: string;
  destinationSlug?: string;
  destinationName?: string;
  destination?: DestinationSummary;
  duration: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  offerSlug?: string;
  rating: number;
  reviewsCount?: number;
  badge?: string;
  image: string;
  images?: string[];
  gallery?: string[];
  overview?: string;
  description: string;
  highlights: string[];
  included: string[];
  excluded: string[];
  inclusions?: string[];
  itinerary: TourItineraryDay[];
  inquiryInfo?: string;
  translations?: TranslationsMap;
  featured?: boolean;
}

export interface PackageItineraryDay {
  day: number;
  title: string;
  desc: string;
  meals?: string;
  accommodation?: string;
  image?: string;
  translations?: TranslationsMap;
  destination?: DestinationSummary;
}

export interface PackageTour {
  id: string;
  slug: string;
  title: string;
  duration: string;
  durationDays: number;
  durationNights: number;
  category: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  offerSlug?: string;
  rating: number;
  reviewsCount?: number;
  badge?: string;
  image: string;
  images?: string[];
  gallery?: string[];
  route: string;
  hotels: string;
  destinationsCovered: string[];
  destinations?: string[];
  destinationDetails?: DestinationSummary[];
  overview?: string;
  description: string;
  highlights: string[];
  dailyItinerary: PackageItineraryDay[];
  itinerary?: PackageItineraryDay[];
  accommodation: string;
  inclusions: string[];
  exclusions: string[];
  translations?: TranslationsMap;
  featured?: boolean;
}

export type Package = PackageTour;

export interface CruiseItineraryDay {
  day: number;
  port: string;
  activity: string;
  desc?: string;
}

export interface CruiseShipInfo {
  yearBuilt?: string;
  length?: string;
  decks?: number;
  cabinsCount?: number;
  dining?: string;
  crewRatio?: string;
}

export interface Cruise {
  id: string;
  slug: string;
  title: string;
  profileName?: string;
  profileTitle?: string;
  cruiseType: string;
  vesselType: string;
  type?: string;
  route: string;
  capacity: string;
  duration: string;
  durationNights: number;
  price: number;
  originalPrice?: number;
  discount?: string;
  offerSlug?: string;
  rating: number;
  reviewsCount?: number;
  badge?: string;
  image: string;
  images?: string[];
  gallery?: string[];
  lead?: string;
  description: string;
  highlights: string[];
  cabins: string;
  amenities: string[];
  shipInfo: CruiseShipInfo;
  itinerary: CruiseItineraryDay[];
  translations?: TranslationsMap;
  featured?: boolean;
}

export interface ExperiencePracticalInfo {
  timing?: string;
  dressCode?: string;
  physicalLevel?: string;
  included?: string[];
}

export interface Experience {
  id: string;
  slug: string;
  title: string;
  location: string;
  category: string;
  destinationId?: string;
  destination?: DestinationSummary;
  duration: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  offerSlug?: string;
  rating?: number;
  reviewsCount?: number;
  image: string;
  gallery: string[];
  badge?: string;
  description: string;
  highlights: string[];
  practicalInfo: ExperiencePracticalInfo;
  inquiryCta?: string;
  translations?: TranslationsMap;
  featured?: boolean;
}

export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  category: string;
  readTime: string;
  date: string;
  publishedAt?: string;
  author: string;
  authorRole?: string;
  authorAvatar?: string;
  content: string[];
  tags?: string[];
  translations?: TranslationsMap;
}

export type Article = JournalArticle;

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface SpecialOffer {
  id: string;
  title: string;
  discount: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  validity: string;
  image: string;
  category: string;
  badge: string;
  slug: string;
  targetType: 'tour' | 'package' | 'cruise' | 'experience';
  translations?: TranslationsMap;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  image: string;
  qualifications: string[];
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  location: string;
  title?: string;
  text: string;
  tourOrCruiseName: string;
  avatar?: string;
  targetType?: string;
  targetId?: string;
  featured?: boolean;
  createdAt?: string;
}

export interface ReviewsSummary {
  averageRating: number;
  totalCount: number;
  ratingBreakdown: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export interface CreatePublicReviewPayload {
  name: string;
  email: string;
  rating: number;
  title?: string;
  comment: string;
  country?: string;
  tripName?: string;
  targetType?: 'tour' | 'package' | 'cruise' | 'experience' | 'general';
  targetId?: string;
  website?: string;
}

export interface TripInquiryPayload {
  destinations: string[];
  travelDates: {
    startDate?: string;
    endDate?: string;
    flexible?: boolean;
  };
  durationDays: number;
  travelers: {
    adults: number;
    children: number;
  };
  interests: string[];
  travelStyle: 'Ultra Luxury' | 'Classic Luxury' | 'Family Comfort' | 'Tailor Made';
  budgetPerPerson: string;
  contactDetails: {
    fullName: string;
    email: string;
    phone: string;
    country: string;
  };
  additionalNotes?: string;
}

export interface NavLinkItem {
  label: string;
  path: string;
  description?: string;
  badge?: string;
  image?: string;
}

export interface MegaMenuCategory {
  title: string;
  links: NavLinkItem[];
}

export interface NavigationConfig {
  destinationsMenu: MegaMenuCategory[];
  toursMenu: MegaMenuCategory[];
  mainLinks: NavLinkItem[];
}

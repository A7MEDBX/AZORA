export type TranslationsMap = Record<string, Record<string, unknown>>;

export interface PracticalInfoDto {
  bestSeason?: string;
  currency?: string;
  climate?: string;
  airport?: string;
  recommendedStay?: string;
  localTips?: string[];
}

export interface DestinationSummaryDto {
  id: string;
  slug: string;
  name: string;
  category?: string;
  image?: string;
  translations?: TranslationsMap;
}

export interface DestinationDto {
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
  practicalInfo?: PracticalInfoDto;
  translations?: TranslationsMap;
  featured: boolean;
}

export interface DestinationDetailDto extends DestinationDto {
  tours: TourDto[];
  packages?: PackageDto[];
  experiences?: ExperienceDto[];
}

export interface TourItineraryDayDto {
  day?: number;
  title: string;
  desc: string;
  duration?: string;
  activity?: string;
}

export interface TourDto {
  id: string;
  slug: string;
  title: string;
  subheadline?: string;
  category: string;
  city?: string;
  destinationId: string;
  destinationSlug?: string;
  destinationName?: string;
  destination?: DestinationSummaryDto;
  duration: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  offerSlug?: string;
  rating: number;
  reviewsCount: number;
  badge?: string;
  image: string;
  images: string[];
  gallery?: string[];
  overview?: string;
  description: string;
  highlights: string[];
  included: string[];
  excluded: string[];
  inclusions: string[];
  itinerary: TourItineraryDayDto[];
  inquiryInfo?: string;
  translations?: TranslationsMap;
  featured: boolean;
}

export interface PackageItineraryDayDto {
  day: number;
  title: string;
  desc: string;
  meals?: string;
  accommodation?: string;
  image?: string;
  translations?: TranslationsMap;
  destination?: DestinationSummaryDto;
}

export interface PackageDto {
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
  reviewsCount: number;
  badge?: string;
  image: string;
  images: string[];
  gallery?: string[];
  route: string;
  hotels: string;
  destinationsCovered: string[];
  destinations: string[];
  destinationDetails?: DestinationSummaryDto[];
  overview?: string;
  description: string;
  highlights: string[];
  dailyItinerary: PackageItineraryDayDto[];
  itinerary: PackageItineraryDayDto[];
  accommodation: string;
  inclusions: string[];
  exclusions: string[];
  translations?: TranslationsMap;
  featured: boolean;
}

export interface CruiseItineraryDayDto {
  day: number;
  port: string;
  activity: string;
  desc?: string;
}

export interface CruiseShipInfoDto {
  yearBuilt?: string;
  length?: string;
  decks?: number;
  cabinsCount?: number;
  dining?: string;
  crewRatio?: string;
}

export interface CruiseDto {
  id: string;
  slug: string;
  title: string;
  profileName?: string;
  profileTitle?: string;
  cruiseType: string;
  vesselType: string;
  type: string;
  route: string;
  capacity: string;
  duration: string;
  durationNights: number;
  price: number;
  originalPrice?: number;
  discount?: string;
  offerSlug?: string;
  rating: number;
  reviewsCount: number;
  badge?: string;
  image: string;
  images: string[];
  gallery?: string[];
  lead?: string;
  description: string;
  highlights: string[];
  cabins: string;
  amenities: string[];
  shipInfo: CruiseShipInfoDto;
  itinerary: CruiseItineraryDayDto[];
  translations?: TranslationsMap;
  featured: boolean;
}

export interface ExperiencePracticalInfoDto {
  timing?: string;
  dressCode?: string;
  physicalLevel?: string;
  included?: string[];
}

export interface ExperienceDto {
  id: string;
  slug: string;
  title: string;
  location: string;
  category: string;
  destinationId?: string;
  destination?: DestinationSummaryDto;
  duration: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  offerSlug?: string;
  rating: number;
  reviewsCount: number;
  image: string;
  gallery: string[];
  badge?: string;
  description: string;
  highlights: string[];
  practicalInfo: ExperiencePracticalInfoDto;
  inquiryCta?: string;
  translations?: TranslationsMap;
  featured: boolean;
}

export interface JournalArticleDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  gallery?: string[];
  category: string;
  readTime: string;
  date: string;
  publishedAt: string;
  author: string;
  authorRole?: string;
  authorAvatar?: string;
  content: string[];
  tags: string[];
  translations?: TranslationsMap;
  featured: boolean;
}

export interface SpecialOfferDto {
  id: string;
  offerSlug: string;
  title: string;
  discount: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  validity: string;
  image: string;
  gallery?: string[];
  category: string;
  badge: string;
  slug: string;
  targetType: 'tour' | 'package' | 'cruise' | 'experience';
  startsAt?: string;
  endsAt?: string;
  translations?: TranslationsMap;
}

export interface ReviewDto {
  id: string;
  author: string;
  rating: number;
  date: string;
  location: string;
  title?: string;
  text: string;
  tourOrCruiseName: string;
  avatar?: string;
  targetType?: 'tour' | 'package' | 'cruise' | 'experience' | 'general';
  targetId?: string;
  featured: boolean;
  createdAt?: string;
}

export interface ReviewsSummaryDto {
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

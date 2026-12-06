import type {
  Destination,
  Tour,
  PackageTour,
  Cruise,
  Experience,
  JournalArticle,
  Review
} from '@/types';

export interface DestinationDetailTemplateProps {
  destination: Destination;
  relatedTours?: Tour[];
}

export interface TourDetailTemplateProps {
  tour: Tour;
  relatedTours?: Tour[];
  reviews?: Review[];
}

export interface PackageDetailTemplateProps {
  packageData: PackageTour;
  relatedPackages?: PackageTour[];
  reviews?: Review[];
}

export interface CruiseDetailTemplateProps {
  cruise: Cruise;
  relatedCruises?: Cruise[];
  reviews?: Review[];
}

export interface ExperienceDetailTemplateProps {
  experience: Experience;
  relatedExperiences?: Experience[];
  reviews?: Review[];
}

export interface ArticleDetailTemplateProps {
  article: JournalArticle;
  relatedArticles?: JournalArticle[];
}

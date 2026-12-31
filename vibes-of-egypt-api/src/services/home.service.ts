import { DEFAULT_LANGUAGE, type SupportedLanguage } from '../config/languages';
import type {
  CruiseDto,
  DestinationDto,
  PackageDto,
  ReviewDto,
  TourDto,
} from '../types/catalog';
import { cachedCatalogQuery } from '../utils/catalogCache';
import { listCruises } from './cruise.service';
import { listDestinations } from './destination.service';
import type { CatalogReadOptions } from './offer.service';
import { listPackages } from './package.service';
import { listApprovedReviews } from './review.service';
import { listTours } from './tour.service';

export interface HomePageDataDto {
  destinations: DestinationDto[];
  tours: TourDto[];
  packages: PackageDto[];
  cruises: CruiseDto[];
  reviews: ReviewDto[];
}

export async function getHomePageData(
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<HomePageDataDto> {
  const cacheScope = options?.slimTranslations ? lang : 'all';

  return cachedCatalogQuery(
    `home:payload:${cacheScope}`,
    async () => {
      const [destinations, tours, packages, cruises, reviews] = await Promise.all([
        listDestinations(lang, options),
        listTours({ lang }, options),
        listPackages({ lang }, options),
        listCruises({ lang }, options),
        listApprovedReviews({ limit: 6 }),
      ]);

      return {
        destinations: destinations.slice(0, 6),
        tours: tours.slice(0, 4),
        packages: packages.slice(0, 3),
        cruises: cruises.slice(0, 3),
        reviews: reviews.slice(0, 6),
      };
    },
    120_000,
    600_000
  );
}

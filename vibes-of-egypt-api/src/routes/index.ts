import { Router, type NextFunction, type Request, type Response } from 'express';
import * as catalogController from '../controllers/catalog.controller';
import { asyncHandler } from '../utils/asyncHandler';
import adminRoutes from './admin';
import cruisesRoutes from './cruises.routes';
import destinationsRoutes from './destinations.routes';
import experiencesRoutes from './experiences.routes';
import healthRoutes from './health.routes';
import inquiriesRoutes from './inquiries.routes';
import journalRoutes from './journal.routes';
import offersRoutes from './offers.routes';
import packagesRoutes from './packages.routes';
import pagesRoutes from './pages.routes';
import reviewsRoutes from './reviews.routes';
import searchRoutes from './search.routes';
import toursRoutes from './tours.routes';
import tripPlansRoutes from './tripPlans.routes';

const router = Router();

// Allow browsers & shared CDNs to cache briefly and serve stale-while-revalidate for instant reloads
function setPublicCatalogCacheHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=1800');
  res.vary('Accept-Encoding');
  next();
}

router.use('/health', healthRoutes);
router.get('/home', setPublicCatalogCacheHeaders, asyncHandler(catalogController.getHomePage));
router.use('/destinations', setPublicCatalogCacheHeaders, destinationsRoutes);
router.use('/tours', setPublicCatalogCacheHeaders, toursRoutes);
router.use('/packages', setPublicCatalogCacheHeaders, packagesRoutes);
router.use('/cruises', setPublicCatalogCacheHeaders, cruisesRoutes);
router.use('/experiences', setPublicCatalogCacheHeaders, experiencesRoutes);
router.use('/journal', setPublicCatalogCacheHeaders, journalRoutes);
router.use('/special-offers', setPublicCatalogCacheHeaders, offersRoutes);
router.use('/pages', setPublicCatalogCacheHeaders, pagesRoutes);
router.use('/reviews', setPublicCatalogCacheHeaders, reviewsRoutes);
router.use('/search', setPublicCatalogCacheHeaders, searchRoutes);
router.use('/inquiries', inquiriesRoutes);
router.use('/trip-plans', tripPlansRoutes);
router.use('/admin', adminRoutes);

export default router;

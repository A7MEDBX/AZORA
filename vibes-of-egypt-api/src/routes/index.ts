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

// Allow browsers & shared CDNs to cache public GET/HEAD catalog reads only
function setPublicCatalogCacheHeaders(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD') {
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=1800');
    res.vary('Accept-Encoding');
    // Only vary on Accept-Language when ?lang= is absent; explicit ?lang= is already
    // part of the URL cache key, avoiding severe Vercel Edge cache fragmentation.
    const hasExplicitLang = typeof req.query.lang === 'string' && req.query.lang.trim().length > 0;
    if (!hasExplicitLang) {
      res.vary('Accept-Language');
    }
    res.vary('Origin');
  } else {
    res.setHeader('Cache-Control', 'private, no-store');
  }
  next();
}

function setNoStoreHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'private, no-store');
  next();
}

router.use('/health', setNoStoreHeaders, healthRoutes);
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
router.use('/inquiries', setNoStoreHeaders, inquiriesRoutes);
router.use('/trip-plans', setNoStoreHeaders, tripPlansRoutes);
router.use('/admin', setNoStoreHeaders, adminRoutes);

export default router;

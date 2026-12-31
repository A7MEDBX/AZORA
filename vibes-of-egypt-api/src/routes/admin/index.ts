import { Router, type Request, type Response } from 'express';
import type { ZodType } from 'zod';
import * as adminController from '../../controllers/admin/catalog.admin.controller';
import * as operationsController from '../../controllers/admin/operations.admin.controller';
import { adminLoginRateLimiter } from '../../middleware/rateLimiter';
import { requireAdmin } from '../../middleware/requireAdmin';
import { uploadSingleImage } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { invalidateCatalogCache, invalidateCatalogCacheByPrefix } from '../../utils/catalogCache';
import { adminLoginSchema } from '../../validators/admin/auth.admin.validator';
import {
  adminListQuerySchema,
  uuidParamSchema,
} from '../../validators/admin/common.validator';
import {
  adminInquiriesQuerySchema,
  updateInquiryStatusSchema,
} from '../../validators/admin/inquiry.admin.validator';
import {
  adminReviewsQuerySchema,
  createAdminReviewSchema,
  updateAdminReviewSchema,
} from '../../validators/admin/review.admin.validator';
import {
  adminTripPlansQuerySchema,
  updateTripPlanStatusSchema,
} from '../../validators/admin/tripPlan.admin.validator';
import { deleteUploadSchema } from '../../validators/admin/upload.admin.validator';
import {
  createCruiseSchema,
  updateCruiseSchema,
} from '../../validators/admin/cruise.validator';
import {
  createDestinationSchema,
  updateDestinationSchema,
} from '../../validators/admin/destination.validator';
import {
  createExperienceSchema,
  updateExperienceSchema,
} from '../../validators/admin/experience.validator';
import {
  createJournalSchema,
  updateJournalSchema,
} from '../../validators/admin/journal.validator';
import { createOfferSchema, updateOfferSchema } from '../../validators/admin/offer.validator';
import {
  createPackageSchema,
  updatePackageSchema,
} from '../../validators/admin/package.validator';
import { createTourSchema, updateTourSchema } from '../../validators/admin/tour.validator';

interface CrudHandlers {
  list: (req: Request, res: Response) => Promise<void>;
  get: (req: Request, res: Response) => Promise<void>;
  create: (req: Request, res: Response) => Promise<void>;
  update: (req: Request, res: Response) => Promise<void>;
  remove: (req: Request, res: Response) => Promise<void>;
  createSchema: ZodType;
  updateSchema: ZodType;
}

function buildCrudRouter(handlers: CrudHandlers): Router {
  const r = Router();

  r.get('/', validate({ query: adminListQuerySchema }), asyncHandler(handlers.list));
  r.get('/:id', validate({ params: uuidParamSchema }), asyncHandler(handlers.get));
  r.post('/', validate({ body: handlers.createSchema }), asyncHandler(handlers.create));
  r.patch(
    '/:id',
    validate({ params: uuidParamSchema, body: handlers.updateSchema }),
    asyncHandler(handlers.update)
  );
  r.delete('/:id', validate({ params: uuidParamSchema }), asyncHandler(handlers.remove));

  return r;
}

const adminRouter = Router();

// Public Admin Login endpoint (issues backend-signed HS256 JWT)
adminRouter.post(
  '/auth/login',
  adminLoginRateLimiter,
  validate({ body: adminLoginSchema }),
  asyncHandler(operationsController.handleAdminLogin)
);

// Enforce backend Admin JWT (`role === 'admin'`) on every subsequent /api/admin/* route
adminRouter.use(requireAdmin);

// Revoke current admin session token on logout
adminRouter.post('/auth/logout', asyncHandler(operationsController.handleAdminLogout));

// Scoped cache invalidation after successful admin mutations so editing one resource
// does not wipe unrelated warm catalog caches (preventing cache stampedes).
const ADMIN_MUTATION_CACHE_PREFIXES: Array<{ match: string; prefixes: string[] }> = [
  {
    match: '/inquiries',
    prefixes: ['admin:inquiries', 'admin:stats', 'admin:notifications'],
  },
  {
    match: '/trip-plans',
    prefixes: ['admin:trip-plans', 'admin:stats', 'admin:notifications'],
  },
  {
    match: '/reviews',
    prefixes: ['reviews:', 'home:', 'admin:reviews', 'admin:stats', 'admin:notifications'],
  },
  {
    match: '/destinations',
    prefixes: [
      'destinations:',
      'tours:',
      'packages:',
      'experiences:',
      'home:',
      'search:',
      'admin:destinations',
      'admin:stats',
    ],
  },
  {
    match: '/tours',
    prefixes: ['tours:', 'destinations:', 'home:', 'search:', 'admin:tours', 'admin:stats'],
  },
  {
    match: '/packages',
    prefixes: ['packages:', 'destinations:', 'home:', 'search:', 'admin:packages', 'admin:stats'],
  },
  {
    match: '/cruises',
    prefixes: ['cruises:', 'home:', 'search:', 'admin:cruises', 'admin:stats'],
  },
  {
    match: '/experiences',
    prefixes: ['experiences:', 'destinations:', 'home:', 'search:', 'admin:experiences', 'admin:stats'],
  },
  {
    match: '/special-offers',
    prefixes: [
      'offers:',
      'tours:',
      'packages:',
      'cruises:',
      'experiences:',
      'destinations:',
      'home:',
      'search:',
      'admin:special-offers',
      'admin:stats',
    ],
  },
  {
    match: '/journal',
    prefixes: ['journal:', 'search:', 'admin:journal', 'admin:stats'],
  },
];

adminRouter.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
    res.on('finish', () => {
      if (res.statusCode < 400) {
        const p = req.path;
        if (p.startsWith('/uploads') || p.startsWith('/auth')) {
          return;
        }
        const matched = ADMIN_MUTATION_CACHE_PREFIXES.find((rule) => p.startsWith(rule.match));
        if (matched) {
          invalidateCatalogCacheByPrefix(...matched.prefixes);
        } else {
          invalidateCatalogCache();
        }
      }
    });
  }
  next();
});

// Admin profile, dashboard KPIs & notifications
adminRouter.get('/me', asyncHandler(operationsController.getAdminMe));
adminRouter.get('/stats', asyncHandler(operationsController.getStats));
adminRouter.get('/notifications', asyncHandler(operationsController.getNotifications));

// Customer inquiries management
const inquiriesAdminRouter = Router();
inquiriesAdminRouter.get(
  '/',
  validate({ query: adminInquiriesQuerySchema }),
  asyncHandler(operationsController.listInquiries)
);
inquiriesAdminRouter.get(
  '/:id',
  validate({ params: uuidParamSchema }),
  asyncHandler(operationsController.getInquiry)
);
inquiriesAdminRouter.patch(
  '/:id',
  validate({ params: uuidParamSchema, body: updateInquiryStatusSchema }),
  asyncHandler(operationsController.updateInquiry)
);
inquiriesAdminRouter.delete(
  '/:id',
  validate({ params: uuidParamSchema }),
  asyncHandler(operationsController.deleteInquiry)
);
adminRouter.use('/inquiries', inquiriesAdminRouter);

// Custom trip plans management
const tripPlansAdminRouter = Router();
tripPlansAdminRouter.get(
  '/',
  validate({ query: adminTripPlansQuerySchema }),
  asyncHandler(operationsController.listTripPlans)
);
tripPlansAdminRouter.get(
  '/:id',
  validate({ params: uuidParamSchema }),
  asyncHandler(operationsController.getTripPlan)
);
tripPlansAdminRouter.patch(
  '/:id',
  validate({ params: uuidParamSchema, body: updateTripPlanStatusSchema }),
  asyncHandler(operationsController.updateTripPlan)
);
tripPlansAdminRouter.delete(
  '/:id',
  validate({ params: uuidParamSchema }),
  asyncHandler(operationsController.deleteTripPlan)
);
adminRouter.use('/trip-plans', tripPlansAdminRouter);

// Reviews moderation
const reviewsAdminRouter = Router();
reviewsAdminRouter.get(
  '/',
  validate({ query: adminReviewsQuerySchema }),
  asyncHandler(operationsController.listReviews)
);
reviewsAdminRouter.post(
  '/',
  validate({ body: createAdminReviewSchema }),
  asyncHandler(operationsController.createReview)
);
reviewsAdminRouter.patch(
  '/:id',
  validate({ params: uuidParamSchema, body: updateAdminReviewSchema }),
  asyncHandler(operationsController.updateReview)
);
reviewsAdminRouter.delete(
  '/:id',
  validate({ params: uuidParamSchema }),
  asyncHandler(operationsController.deleteReview)
);
adminRouter.use('/reviews', reviewsAdminRouter);

// Cloudinary Media Storage uploads
const uploadsAdminRouter = Router();
uploadsAdminRouter.post('/image', uploadSingleImage, asyncHandler(operationsController.uploadImage));
uploadsAdminRouter.delete(
  '/image',
  validate({ body: deleteUploadSchema }),
  asyncHandler(operationsController.deleteImage)
);
adminRouter.use('/uploads', uploadsAdminRouter);

adminRouter.use(
  '/destinations',
  buildCrudRouter({
    list: adminController.listDestinations,
    get: adminController.getDestination,
    create: adminController.createDestination,
    update: adminController.updateDestination,
    remove: adminController.deleteDestination,
    createSchema: createDestinationSchema,
    updateSchema: updateDestinationSchema,
  })
);

adminRouter.use(
  '/tours',
  buildCrudRouter({
    list: adminController.listTours,
    get: adminController.getTour,
    create: adminController.createTour,
    update: adminController.updateTour,
    remove: adminController.deleteTour,
    createSchema: createTourSchema,
    updateSchema: updateTourSchema,
  })
);

adminRouter.use(
  '/packages',
  buildCrudRouter({
    list: adminController.listPackages,
    get: adminController.getPackage,
    create: adminController.createPackage,
    update: adminController.updatePackage,
    remove: adminController.deletePackage,
    createSchema: createPackageSchema,
    updateSchema: updatePackageSchema,
  })
);

adminRouter.use(
  '/cruises',
  buildCrudRouter({
    list: adminController.listCruises,
    get: adminController.getCruise,
    create: adminController.createCruise,
    update: adminController.updateCruise,
    remove: adminController.deleteCruise,
    createSchema: createCruiseSchema,
    updateSchema: updateCruiseSchema,
  })
);

adminRouter.use(
  '/experiences',
  buildCrudRouter({
    list: adminController.listExperiences,
    get: adminController.getExperience,
    create: adminController.createExperience,
    update: adminController.updateExperience,
    remove: adminController.deleteExperience,
    createSchema: createExperienceSchema,
    updateSchema: updateExperienceSchema,
  })
);

adminRouter.use(
  '/special-offers',
  buildCrudRouter({
    list: adminController.listOffers,
    get: adminController.getOffer,
    create: adminController.createOffer,
    update: adminController.updateOffer,
    remove: adminController.deleteOffer,
    createSchema: createOfferSchema,
    updateSchema: updateOfferSchema,
  })
);

adminRouter.use(
  '/journal',
  buildCrudRouter({
    list: adminController.listJournal,
    get: adminController.getJournal,
    create: adminController.createJournal,
    update: adminController.updateJournal,
    remove: adminController.deleteJournal,
    createSchema: createJournalSchema,
    updateSchema: updateJournalSchema,
  })
);

export default adminRouter;

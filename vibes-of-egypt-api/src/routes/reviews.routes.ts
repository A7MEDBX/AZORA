import { Router } from 'express';
import * as catalogController from '../controllers/catalog.controller';
import { submissionBurstLimiter, submissionRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { reviewsQuerySchema } from '../validators/catalog.validator';
import { createPublicReviewSchema } from '../validators/review.validator';

const router = Router();

router.get(
  '/',
  validate({ query: reviewsQuerySchema }),
  asyncHandler(catalogController.getReviews)
);

router.post(
  '/',
  submissionBurstLimiter,
  submissionRateLimiter,
  validate({ body: createPublicReviewSchema }),
  asyncHandler(catalogController.submitReview)
);

export default router;

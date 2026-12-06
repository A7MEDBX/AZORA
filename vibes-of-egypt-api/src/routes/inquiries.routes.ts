import { Router } from 'express';
import { handleCreateInquiry } from '../controllers/inquiry.controller';
import { submissionBurstLimiter, submissionRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { createInquirySchema } from '../validators/inquiry.validator';

const router = Router();

// Public submission endpoint ONLY (no GET/PUT/PATCH/DELETE exposed)
router.post(
  '/',
  submissionBurstLimiter,
  submissionRateLimiter,
  validate({ body: createInquirySchema }),
  asyncHandler(handleCreateInquiry)
);

export default router;

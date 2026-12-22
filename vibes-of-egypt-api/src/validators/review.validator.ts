import { z } from 'zod';
import { sanitizeMultiline, sanitizeSingleLine, stripHtmlTags } from '../utils/sanitize';

const sanitizePlainSingleLine = (val: string) => sanitizeSingleLine(stripHtmlTags(val));
const sanitizePlainMultiline = (val: string) => sanitizeMultiline(stripHtmlTags(val));

const optionalTrimmedString = (maxLength: number, label: string) =>
  z
    .string()
    .transform(sanitizePlainSingleLine)
    .pipe(z.string().max(maxLength, `${label} must be at most ${maxLength} characters`))
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined));

export const createPublicReviewSchema = z
  .object({
    name: z
      .string({ required_error: 'Name is required' })
      .transform(sanitizePlainSingleLine)
      .pipe(
        z
          .string()
          .min(2, 'Name must be at least 2 characters')
          .max(80, 'Name must be at most 80 characters')
      ),
    email: z
      .string({ required_error: 'Email is required' })
      .transform((val) => sanitizeSingleLine(val).toLowerCase())
      .pipe(
        z
          .string()
          .email('Please provide a valid email address')
          .max(254, 'Email is too long')
      ),
    rating: z.coerce
      .number({ required_error: 'Rating is required', invalid_type_error: 'Rating must be a number' })
      .int('Rating must be a whole number between 1 and 5')
      .min(1, 'Rating must be at least 1 star')
      .max(5, 'Rating must be at most 5 stars'),
    title: optionalTrimmedString(100, 'Title'),
    comment: z
      .string({ required_error: 'Review message is required' })
      .transform(sanitizePlainMultiline)
      .pipe(
        z
          .string()
          .min(10, 'Review message must be at least 10 characters')
          .max(1200, 'Review message must be at most 1200 characters')
      ),
    country: optionalTrimmedString(60, 'Country'),
    tripName: optionalTrimmedString(120, 'Trip name'),
    targetType: z.enum(['tour', 'package', 'cruise', 'experience', 'general']).optional(),
    targetId: optionalTrimmedString(150, 'Target ID'),
    // Anti-bot honeypot field (must remain empty for legitimate users)
    website: z.string().max(200).optional(),
  })
  .strict();

export type CreatePublicReviewInput = z.infer<typeof createPublicReviewSchema>;

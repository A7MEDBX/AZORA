import { z } from 'zod';

export const SEARCH_TYPES = [
  'all',
  'destination',
  'tour',
  'package',
  'cruise',
  'experience',
  'journal',
] as const;

export const searchQuerySchema = z.object({
  q: z
    .string({ error: 'Search query "q" is required' })
    .trim()
    .min(1, 'Search query "q" must be at least 1 character')
    .max(100, 'Search query "q" must be at most 100 characters'),
  type: z.enum(SEARCH_TYPES).default('all'),
  lang: z.string().trim().min(2).max(16).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type SearchType = (typeof SEARCH_TYPES)[number];
export type SearchQuery = z.infer<typeof searchQuerySchema>;

import { z } from 'zod';

/** POST /api/reviews body (ReviewCreateInput). */
export const reviewCreateSchema = z.object({
  bookingId: z.string().uuid('Unknown lesson.'),
  rating: z.coerce.number().int('Choose 1 to 5 stars.').min(1, 'Choose 1 to 5 stars.').max(5, 'Choose 1 to 5 stars.'),
  comment: z
    .string()
    .trim()
    .max(1000, 'Keep the comment under 1000 characters.')
    .optional()
    .transform((v) => v || undefined),
});

/** GET /api/reviews?tutorId=&page= */
export const reviewListSchema = z.object({
  tutorId: z.string().uuid('Unknown tutor.'),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

export const REVIEWS_PAGE_SIZE = 10;

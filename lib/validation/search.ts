import { z } from 'zod';
import { LEVELS, PAGE_SIZE } from '@/lib/constants';
import type { EducationLevel, TutorSearchParams } from '@/lib/types';

const LEVEL_VALUES = LEVELS.map((l) => l.value) as [EducationLevel, ...EducationLevel[]];

/** Treat '' / null / undefined from the query string as "not set". */
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' || v === null || v === undefined ? undefined : v), schema.optional());

const bool = z.preprocess((v) => {
  if (v === 'true' || v === '1' || v === true) return true;
  if (v === 'false' || v === '0' || v === false) return false;
  return v;
}, z.boolean());

export const SORTS = ['relevance', 'rating', 'fee_asc', 'fee_desc', 'newest'] as const;

/**
 * Validates the /tutors query string (also used by GET /api/tutors).
 * Numbers and booleans arrive as strings, so they are coerced; pageSize is clamped to 50.
 */
export const tutorSearchSchema = z.object({
  q: optional(z.string().trim().max(100)),
  subjectId: optional(z.coerce.number().int().positive()),
  country: optional(z.string().trim().max(60)),
  city: optional(z.string().trim().max(80)),
  verifiedOnly: optional(bool),
  level: optional(z.enum(LEVEL_VALUES)),
  mode: optional(z.enum(['online', 'in_person'])),
  minFee: optional(z.coerce.number().min(0).max(1_000_000)),
  maxFee: optional(z.coerce.number().min(0).max(1_000_000)),
  minRating: optional(z.coerce.number().min(1).max(5)),
  sort: optional(z.enum(SORTS)),
  page: optional(z.coerce.number().int().min(1).max(1000)),
  pageSize: optional(
    z.coerce
      .number()
      .int()
      .min(1)
      .transform((n) => Math.min(n, 50)),
  ),
});

/** Parse a URLSearchParams / Next `searchParams` object into safe search params. */
export function parseSearchParams(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): { ok: true; data: TutorSearchParams } | { ok: false; message: string } {
  const raw: Record<string, string | undefined> = {};
  if (input instanceof URLSearchParams) {
    input.forEach((value, key) => {
      raw[key] = value;
    });
  } else {
    for (const [key, value] of Object.entries(input)) raw[key] = Array.isArray(value) ? value[0] : value;
  }
  const result = tutorSearchSchema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, message: `${issue.path.join('.') || 'query'}: ${issue.message}` };
  }
  return {
    ok: true,
    data: {
      ...result.data,
      q: result.data.q || undefined,
      sort: result.data.sort ?? 'relevance',
      page: result.data.page ?? 1,
      pageSize: result.data.pageSize ?? PAGE_SIZE,
    },
  };
}

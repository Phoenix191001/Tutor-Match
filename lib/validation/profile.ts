import { z } from 'zod';
import { CURRENCIES, LEVELS, TIMEZONES } from '@/lib/constants';
import type { EducationLevel, TutorProfile } from '@/lib/types';

/** Zod schema + completeness rule for the tutor profile (form + PUT /api/tutor/profile). */

export const MAX_SUBJECTS = 12;
export const MIN_BIO = 80;

const LEVEL_VALUES = LEVELS.map((l) => l.value) as [EducationLevel, ...EducationLevel[]];

export const tutorProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name.').max(80).optional(),
    avatarUrl: z.string().url().max(500).nullable().optional(),
    headline: z.string().trim().max(120, 'Use at most 120 characters.'),
    bio: z.string().trim().max(2000, 'Use at most 2000 characters.'),
    experienceYears: z.coerce.number().int('Whole years only.').min(0).max(60, 'Use 60 or less.'),
    hourlyFee: z.coerce.number().min(0, 'The fee cannot be negative.').max(1_000_000, 'That fee looks too high.'),
    currency: z.enum(CURRENCIES),
    levels: z.array(z.enum(LEVEL_VALUES)).max(LEVELS.length),
    teachingMode: z.enum(['online', 'in_person', 'both']),
    country: z.string().trim().max(60).nullable(),
    city: z.string().trim().max(60, 'Use at most 60 characters.').nullable(),
    serviceArea: z.string().trim().max(120, 'Use at most 120 characters.').nullable(),
    timezone: z.enum(TIMEZONES),
    subjectIds: z
      .array(z.number().int().positive())
      .max(MAX_SUBJECTS, `Choose at most ${MAX_SUBJECTS} subjects.`)
      .refine((ids) => new Set(ids).size === ids.length, 'Each subject only once.'),
    isPublished: z.boolean(),
  })
  .transform((v) => ({
    ...v,
    // A service area only makes sense for in-person teaching; never store a stale one.
    serviceArea: v.teachingMode === 'online' ? null : v.serviceArea || null,
    country: v.country || null,
    city: v.city || null,
    levels: Array.from(new Set(v.levels)),
  }));
export type TutorProfileInput = z.input<typeof tutorProfileSchema>;
export type TutorProfilePayload = z.output<typeof tutorProfileSchema>;

export type CompletenessItem = { key: string; label: string; href: string };
export type Completeness = { percent: number; missing: string[]; items: CompletenessItem[] };

const CHECKS: (CompletenessItem & {
  ok: (tp: Partial<TutorProfile>, subjectCount: number, hasAvatar: boolean, slots: number) => boolean;
})[] = [
  { key: 'headline', label: 'Add a headline', href: '/tutor/profile', ok: (tp) => !!tp.headline?.trim() },
  { key: 'bio', label: `Write a bio of at least ${MIN_BIO} characters`, href: '/tutor/profile', ok: (tp) => (tp.bio?.trim().length ?? 0) >= MIN_BIO },
  { key: 'fee', label: 'Set your hourly fee', href: '/tutor/profile', ok: (tp) => Number(tp.hourly_fee ?? 0) > 0 },
  { key: 'subjects', label: 'Choose at least one subject', href: '/tutor/profile', ok: (_tp, n) => n > 0 },
  { key: 'levels', label: 'Choose the levels you teach', href: '/tutor/profile', ok: (tp) => (tp.levels?.length ?? 0) > 0 },
  { key: 'location', label: 'Add your country and city', href: '/tutor/profile', ok: (tp) => !!tp.country && !!tp.city?.trim() },
  { key: 'avatar', label: 'Upload a profile photo', href: '/tutor/profile', ok: (_tp, _n, hasAvatar) => hasAvatar },
  { key: 'availability', label: 'Set your weekly availability', href: '/tutor/availability', ok: (_tp, _n, _a, slots) => slots > 0 },
];

/** 8 checks, 12.5% each. `missing` holds the human labels; `items` adds the page to fix each one. */
export function computeCompleteness(
  tp: Partial<TutorProfile>,
  subjectIds: number[],
  hasAvatar: boolean,
  slotsCount: number,
): Completeness {
  const items = CHECKS.filter((c) => !c.ok(tp, subjectIds.length, hasAvatar, slotsCount)).map(
    ({ key, label, href }) => ({ key, label, href }),
  );
  const done = CHECKS.length - items.length;
  return { percent: Math.round((done / CHECKS.length) * 100), missing: items.map((i) => i.label), items };
}

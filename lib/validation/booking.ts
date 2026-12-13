import { z } from 'zod';
import { DURATIONS } from '@/lib/constants';

/** POST /api/bookings body (BookingCreateInput). startsAt is an ISO UTC string from the browser. */
export const bookingCreateSchema = z.object({
  tutorId: z.string().uuid('Choose a tutor.'),
  subjectId: z.coerce.number().int().positive('Choose a subject.'),
  startsAt: z.string().datetime({ offset: true, message: 'Choose a time.' }),
  durationMinutes: z.coerce
    .number()
    .refine((n): n is (typeof DURATIONS)[number] => (DURATIONS as readonly number[]).includes(n), 'Choose a duration.'),
  mode: z.enum(['online', 'in_person'], { message: 'Choose online or in person.' }),
  note: z
    .string()
    .trim()
    .max(500, 'Keep the note under 500 characters.')
    .optional()
    .transform((v) => v || undefined),
});

/** GET /api/bookings?role=student|tutor&status=pending,accepted&scope=upcoming|past */
export const BOOKING_STATUSES = ['pending', 'accepted', 'declined', 'cancelled', 'completed'] as const;
export const bookingListSchema = z.object({
  role: z.enum(['student', 'tutor']).optional(),
  status: z
    .string()
    .optional()
    .transform((s) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : undefined))
    .pipe(z.array(z.enum(BOOKING_STATUSES)).optional()),
  scope: z.enum(['upcoming', 'past']).optional(),
});

/** PATCH /api/bookings/[id] body */
export const bookingActionSchema = z.object({
  action: z.enum(['accept', 'decline', 'cancel', 'complete'], { message: 'Unknown action.' }),
});

/** GET /api/tutors/[id]/slots?date=YYYY-MM-DD&duration=60 */
export const slotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  duration: z.coerce
    .number()
    .refine((n) => (DURATIONS as readonly number[]).includes(n), 'duration must be 30, 60, 90 or 120')
    .default(60),
});

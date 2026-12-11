import { z } from 'zod';

/** Zod schema for the weekly availability planner (form + PUT /api/availability). */

export const MAX_RANGES_PER_DAY = 4;

// HH:MM, 30-minute steps only (":00" or ":30").
const TIME_RE = /^([0-1][0-9]|2[0-3]):(00|30)$/;

export const availabilitySlotSchema = z
  .object({
    day_of_week: z.number().int().min(0).max(6),
    start_time: z.string().regex(TIME_RE, 'Use a time in 30-minute steps, e.g. 09:00 or 09:30.'),
    end_time: z.string().regex(TIME_RE, 'Use a time in 30-minute steps, e.g. 09:00 or 09:30.'),
  })
  .refine((data) => data.end_time > data.start_time, {
    message: 'End time must be after start time.',
    path: ['end_time'],
  });

export const availabilityUpdateSchema = z
  .object({
    slots: z.array(availabilitySlotSchema).max(7 * MAX_RANGES_PER_DAY),
  })
  .superRefine((data, ctx) => {
    for (let day = 0; day <= 6; day++) {
      const daySlots = data.slots
        .filter((s) => s.day_of_week === day)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));

      if (daySlots.length > MAX_RANGES_PER_DAY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Use at most ${MAX_RANGES_PER_DAY} time ranges per day.`,
          path: ['slots'],
        });
      }
      for (let i = 0; i < daySlots.length - 1; i++) {
        if (daySlots[i].end_time > daySlots[i + 1].start_time) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Time ranges on the same day must not overlap.',
            path: ['slots'],
          });
          break;
        }
      }
    }
  });

import { z } from 'zod';
import { SLOT_STEP_MINUTES } from '@/lib/constants';

export const availabilitySlotSchema = z.object({
  day_of_week: z.number().int().min(0).max(6),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format'),
  end_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format'),
}).refine(
  (data) => {
    const [startH, startM] = data.start_time.split(':').map(Number);
    const [endH, endM] = data.end_time.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    return endMinutes > startMinutes;
  },
  { message: 'End time must be after start time', path: ['end_time'] }
);

export const availabilityUpdateSchema = z.object({
  slots: z.array(availabilitySlotSchema),
}).refine(
  (data) => {
    // Check for overlaps within the same day
    for (let day = 0; day <= 6; day++) {
      const daySlots = data.slots.filter((s) => s.day_of_week === day);
      if (daySlots.length === 0) continue;

      // Sort by start time
      daySlots.sort((a, b) => a.start_time.localeCompare(b.start_time));

      for (let i = 0; i < daySlots.length - 1; i++) {
        if (daySlots[i].end_time > daySlots[i + 1].start_time) {
          return false;
        }
      }
    }
    return true;
  },
  { message: 'Time slots overlap', path: ['slots'] }
);

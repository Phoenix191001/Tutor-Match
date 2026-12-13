import type { SupabaseClient } from '@supabase/supabase-js';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { MAX_DAYS_AHEAD, MIN_LEAD_HOURS, SLOT_STEP_MINUTES } from '@/lib/constants';
import type { AvailabilitySlot } from '@/lib/types';

/**
 * Booking time rules (Feature 8), shared by GET /api/tutors/[id]/slots and POST /api/bookings so the
 * times we OFFER and the times we ACCEPT can never disagree.
 *
 * Time rule: the database stores UTC. Availability is wall-clock time in the tutor's timezone,
 * converted with date-fns-tz (never manual hour arithmetic).
 */

type Range = { starts_at: string; ends_at: string };
const MINUTE = 60_000;

/** Weekday (0 = Sunday) of a calendar date written as YYYY-MM-DD. Same in every timezone. */
export function weekdayOf(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

const toMinutes = (hhmmss: string) => {
  const [h, m] = hhmmss.split(':').map(Number);
  return h * 60 + m;
};
const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/**
 * Free start times (UTC ISO strings) on `date` (the tutor's calendar day) for a lesson of
 * `duration` minutes: inside ONE availability range, at least MIN_LEAD_HOURS from now, at most
 * MAX_DAYS_AHEAD away, and not overlapping an accepted lesson.
 */
export function freeStartTimes(opts: {
  date: string;
  duration: number;
  timezone: string;
  availability: Pick<AvailabilitySlot, 'day_of_week' | 'start_time' | 'end_time'>[];
  busy: Range[];
  now?: Date;
}): string[] {
  const now = opts.now ?? new Date();
  const earliest = now.getTime() + MIN_LEAD_HOURS * 60 * MINUTE;
  const latest = now.getTime() + MAX_DAYS_AHEAD * 24 * 60 * MINUTE;
  const dow = weekdayOf(opts.date);
  const busy = opts.busy.map((b) => [Date.parse(b.starts_at), Date.parse(b.ends_at)] as const);

  const out = new Set<string>();
  for (const range of opts.availability.filter((a) => a.day_of_week === dow)) {
    const from = toMinutes(range.start_time);
    const until = toMinutes(range.end_time);
    for (let m = from; m + opts.duration <= until; m += SLOT_STEP_MINUTES) {
      const start = fromZonedTime(`${opts.date}T${hhmm(m)}:00`, opts.timezone).getTime();
      const end = start + opts.duration * MINUTE;
      if (start < earliest || start > latest) continue;
      if (busy.some(([bs, be]) => start < be && end > bs)) continue;
      out.add(new Date(start).toISOString());
    }
  }
  return [...out].sort();
}

/** The tutor's calendar day (YYYY-MM-DD) that a UTC instant falls on. */
export function tutorDateOf(iso: string, timezone: string): string {
  return formatInTimeZone(new Date(iso), timezone, 'yyyy-MM-dd');
}

/**
 * Loads what freeStartTimes needs for one tutor and one of their calendar days:
 * weekly availability and accepted lessons around that day (via the m_001 function, which
 * returns only time ranges — no student details).
 */
export async function loadDay(supabase: SupabaseClient, tutorId: string, date: string, timezone: string) {
  const dayStart = fromZonedTime(`${date}T00:00:00`, timezone);
  const from = new Date(dayStart.getTime() - 12 * 60 * MINUTE).toISOString();
  const to = new Date(dayStart.getTime() + 36 * 60 * MINUTE).toISOString();

  const [avail, busy] = await Promise.all([
    supabase.from('availability_slots').select('day_of_week, start_time, end_time').eq('tutor_id', tutorId),
    supabase.rpc('tutor_busy_ranges', { p_tutor: tutorId, p_from: from, p_to: to }),
  ]);
  if (avail.error) return { error: avail.error };
  let busyRows = (busy.data ?? []) as Range[];
  if (busy.error) {
    // PGRST202 = function not found: migration m_001 has not been run yet. Keep booking usable;
    // the database still refuses two overlapping ACCEPTED lessons (exclusion constraint).
    if (busy.error.code !== 'PGRST202') return { error: busy.error };
    console.warn('[booking] tutor_busy_ranges() missing — run supabase/migrations/m_001_tutor_busy_ranges.sql');
    busyRows = [];
  }
  return { availability: (avail.data ?? []) as AvailabilitySlot[], busy: busyRows };
}

/** Weekdays (tutor's calendar) on which the tutor has any availability, for the day strip. */
export async function availableWeekdays(supabase: SupabaseClient, tutorId: string) {
  const { data, error } = await supabase.from('availability_slots').select('day_of_week').eq('tutor_id', tutorId);
  if (error) return { error };
  return { weekdays: [...new Set((data ?? []).map((r: { day_of_week: number }) => r.day_of_week))].sort() };
}

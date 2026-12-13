import { createClient } from '@/lib/supabase/server';
import { dbError, fail, ok } from '@/lib/api';
import { availableWeekdays, freeStartTimes, loadDay } from '@/lib/booking-rules';
import { slotsQuerySchema } from '@/lib/validation/booking';

export const dynamic = 'force-dynamic';

/**
 * GET /api/tutors/[id]/slots?date=YYYY-MM-DD&duration=60
 * -> SlotsResponse { slots: {startsAt, endsAt}[], timezone } plus `weekdays` (tutor's days with availability,
 * used for the dots on the day strip). `date` is a day in the TUTOR's calendar; times are UTC ISO strings.
 */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const url = new URL(req.url);
  const parsed = slotsQuerySchema.safeParse({
    date: url.searchParams.get('date') ?? undefined,
    duration: url.searchParams.get('duration') ?? undefined,
  });
  if (!parsed.success) return fail('validation', parsed.error.issues[0].message, 400);
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return fail('not_found', 'Tutor not found.', 404);

  const supabase = createClient();
  const { data: tutor, error } = await supabase
    .from('tutor_directory')
    .select('tutor_id, timezone')
    .eq('tutor_id', params.id)
    .maybeSingle();
  if (error) return dbError(error);
  if (!tutor) return fail('not_found', 'Tutor not found.', 404);

  const [day, days] = await Promise.all([
    loadDay(supabase, tutor.tutor_id, parsed.data.date, tutor.timezone),
    availableWeekdays(supabase, tutor.tutor_id),
  ]);
  if ('error' in day && day.error) return dbError(day.error);
  if ('error' in days && days.error) return dbError(days.error);

  const duration = parsed.data.duration;
  const starts = freeStartTimes({
    date: parsed.data.date,
    duration,
    timezone: tutor.timezone,
    availability: day.availability ?? [],
    busy: day.busy ?? [],
  });
  return ok({
    slots: starts.map((s) => ({ startsAt: s, endsAt: new Date(Date.parse(s) + duration * 60_000).toISOString() })),
    timezone: tutor.timezone as string,
    weekdays: days.weekdays ?? [],
  });
}

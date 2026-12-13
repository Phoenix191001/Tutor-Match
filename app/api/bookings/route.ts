import { NextResponse } from 'next/server';
import { dbError, fail, ok, parseBody, requireRole, requireUser } from '@/lib/api';
import { freeStartTimes, loadDay, tutorDateOf } from '@/lib/booking-rules';
import { listBookings } from '@/lib/bookings';
import { bookingCreateSchema, bookingListSchema } from '@/lib/validation/booking';
import type { Booking } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * GET /api/bookings?role=student|tutor&status=&scope=upcoming|past -> { bookings: BookingWithParties[] }
 * (Feature 9). `role` defaults to the user's own role; RLS only returns the user's own bookings.
 */
export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const url = new URL(req.url);
  const parsed = bookingListSchema.safeParse({
    role: url.searchParams.get('role') ?? undefined,
    status: url.searchParams.get('status') ?? undefined,
    scope: url.searchParams.get('scope') ?? undefined,
  });
  if (!parsed.success) return fail('validation', parsed.error.issues[0].message, 400);
  const role = parsed.data.role ?? (auth.profile.role === 'tutor' ? 'tutor' : 'student');
  const result = await listBookings(auth.supabase, auth.user.id, { ...parsed.data, role });
  if (result.error) return dbError(result.error);
  return ok({ bookings: result.bookings });
}

/**
 * POST /api/bookings — a student or parent requests a lesson (Feature 8).
 * Re-checks everything the panel showed (never trust the browser): tutor is published, teaches the subject
 * and the mode, and the start time is one of the tutor's free slots. Inserts as the signed-in user (RLS).
 */
export async function POST(req: Request) {
  const auth = await requireRole(['student', 'parent']);
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(bookingCreateSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { supabase, user } = auth;
  const input = parsed.data;

  const { data: tutor, error: tutorError } = await supabase
    .from('tutor_directory')
    .select('tutor_id, full_name, timezone, teaching_mode, subject_ids')
    .eq('tutor_id', input.tutorId)
    .maybeSingle();
  if (tutorError) return dbError(tutorError);
  if (!tutor) return fail('not_found', 'This tutor is not taking requests right now.', 404);
  if (tutor.tutor_id === user.id) return fail('validation', 'You cannot book yourself.', 400);
  if (!(tutor.subject_ids as number[]).includes(input.subjectId)) {
    return fail('validation', `${tutor.full_name} does not teach that subject.`, 400);
  }
  if (tutor.teaching_mode !== 'both' && tutor.teaching_mode !== input.mode) {
    return fail('validation', `${tutor.full_name} only teaches ${tutor.teaching_mode === 'online' ? 'online' : 'in person'}.`, 400);
  }

  // The requested start must be exactly one of the free slots (inside availability, not too soon,
  // not too far ahead, not overlapping an accepted lesson).
  const startsAt = new Date(input.startsAt).toISOString();
  const date = tutorDateOf(startsAt, tutor.timezone);
  const day = await loadDay(supabase, tutor.tutor_id, date, tutor.timezone);
  if ('error' in day && day.error) return dbError(day.error);
  const free = freeStartTimes({
    date,
    duration: input.durationMinutes,
    timezone: tutor.timezone,
    availability: day.availability ?? [],
    busy: day.busy ?? [],
  });
  if (!free.includes(startsAt)) {
    return fail('conflict', 'That time is not available any more. Please pick one of the free times shown.', 409);
  }

  const endsAt = new Date(Date.parse(startsAt) + input.durationMinutes * 60_000).toISOString();
  const { data: booking, error } = await supabase
    .from('bookings')
    .insert({
      student_id: user.id,
      tutor_id: tutor.tutor_id,
      subject_id: input.subjectId,
      starts_at: startsAt,
      ends_at: endsAt,
      mode: input.mode,
      note: input.note ?? null,
    })
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') {
      return fail('conflict', 'You already have a request for this time with this tutor.', 409);
    }
    return dbError(error);
  }
  return ok({ booking: booking as Booking }, 201);
}

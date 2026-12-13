import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { dbError, fail, ok, parseBody, requireRole } from '@/lib/api';
import { tutorReviews } from '@/lib/reviews';
import { reviewCreateSchema, reviewListSchema } from '@/lib/validation/review';

export const dynamic = 'force-dynamic';

/** GET /api/reviews?tutorId=&page= -> { reviews, summary, hasMore }  (public) */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = reviewListSchema.safeParse({
    tutorId: url.searchParams.get('tutorId') ?? undefined,
    page: url.searchParams.get('page') ?? undefined,
  });
  if (!parsed.success) return fail('validation', parsed.error.issues[0].message, 400);
  const result = await tutorReviews(createClient(), parsed.data.tutorId, parsed.data.page);
  if (result.error) return dbError(result.error);
  return ok({ reviews: result.reviews, summary: result.summary, hasMore: result.hasMore });
}

/**
 * POST /api/reviews { bookingId, rating, comment? } -> { review } (201)
 * Only the booking's student, only after the lesson is completed, only once. The tutor comes from the
 * booking, never from the browser. RLS (reviews_insert) and the unique booking_id enforce the same rules.
 */
export async function POST(req: Request) {
  const auth = await requireRole(['student', 'parent']);
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(reviewCreateSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { supabase, user } = auth;

  const { data: booking, error: bookingError } = await supabase
    .from('bookings')
    .select('id, student_id, tutor_id, status')
    .eq('id', parsed.data.bookingId)
    .maybeSingle();
  if (bookingError) return dbError(bookingError);
  if (!booking || booking.student_id !== user.id) return fail('not_found', 'Lesson not found.', 404);
  if (booking.status !== 'completed') {
    return fail('validation', 'You can review a lesson once it is marked completed.', 400);
  }

  const { data, error } = await supabase
    .from('reviews')
    .insert({
      booking_id: booking.id,
      student_id: user.id,
      tutor_id: booking.tutor_id,
      rating: parsed.data.rating,
      comment: parsed.data.comment ?? null,
    })
    .select('id, booking_id, tutor_id, rating, comment, created_at')
    .single();
  if (error) {
    if (error.code === '23505') return fail('conflict', 'You already reviewed this lesson.', 409);
    return dbError(error);
  }
  return ok({ review: data }, 201);
}

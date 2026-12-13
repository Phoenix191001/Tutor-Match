import type { SupabaseClient } from '@supabase/supabase-js';
import type { BookingStatus, BookingWithParties, VerificationStatus } from '@/lib/types';

/** BookingWithParties (shared contract) plus the tutor's public verification status for the badge. */
export type BookingView = BookingWithParties & {
  tutor: BookingWithParties['tutor'] & { verification_status: VerificationStatus };
  /** The student's own star rating for this lesson, if they reviewed it. */
  review_rating: number | null;
};

/** Which tab a booking belongs to, from the student's or the tutor's point of view. */
export function bookingTab(b: BookingWithParties, perspective: 'student' | 'tutor', now = Date.now()) {
  const started = Date.parse(b.starts_at) <= now;
  const ended = Date.parse(b.ends_at) <= now;
  if (perspective === 'tutor') {
    if (b.status === 'pending' && !started) return 'pending';
    if (b.status === 'accepted' && !ended) return 'upcoming';
    return 'history';
  }
  if (b.status === 'accepted' && !ended) return 'upcoming';
  if (b.status === 'pending' && !started) return 'pending';
  if (b.status === 'cancelled' || b.status === 'declined') return 'cancelled';
  return 'past'; // completed, accepted-but-finished, or a request that expired unanswered
}

/**
 * Bookings of the signed-in user with the people, subject, tutor timezone and review flag joined in
 * (Feature 9). Shared by GET /api/bookings and the server-rendered dashboard / requests pages.
 * RLS decides which rows come back: only bookings where the user is the student or the tutor.
 */

type Party = { id: string; full_name: string; avatar_url: string | null };
type Row = BookingWithParties & {
  subject: { name: string } | null;
  student_p: Party | null;
  tutor_p: Party | null;
};

export async function listBookings(
  supabase: SupabaseClient,
  userId: string,
  opts: { role: 'student' | 'tutor'; status?: BookingStatus[]; scope?: 'upcoming' | 'past' },
) {
  const nowIso = new Date().toISOString();
  let query = supabase
    .from('bookings')
    .select(
      '*, subject:subjects(name), student_p:profiles!bookings_student_id_fkey(id, full_name, avatar_url), tutor_p:profiles!bookings_tutor_id_fkey(id, full_name, avatar_url)',
    )
    .eq(opts.role === 'tutor' ? 'tutor_id' : 'student_id', userId);
  if (opts.status?.length) query = query.in('status', opts.status);
  // "Upcoming" = not finished yet (a lesson in progress is still upcoming).
  if (opts.scope === 'upcoming') query = query.gt('ends_at', nowIso);
  if (opts.scope === 'past') query = query.lte('ends_at', nowIso);
  query = query.order('starts_at', { ascending: opts.scope !== 'past' });

  const { data, error } = await query;
  if (error) return { error };
  const rows = (data ?? []) as Row[];
  if (rows.length === 0) return { bookings: [] as BookingView[] };

  // Tutor timezone + verification badge (public view; a tutor's own profile row as fallback)
  // and which bookings already have a review.
  const tutorIds = [...new Set(rows.map((r) => r.tutor_id))];
  const [dir, own, reviews] = await Promise.all([
    supabase.from('tutor_directory').select('tutor_id, timezone, verification_status').in('tutor_id', tutorIds),
    supabase.from('tutor_profiles').select('tutor_id, timezone').in('tutor_id', tutorIds),
    supabase.from('reviews').select('booking_id, rating').in('booking_id', rows.map((r) => r.id)),
  ]);
  if (dir.error) return { error: dir.error };
  if (own.error) return { error: own.error };
  if (reviews.error) return { error: reviews.error };
  type Dir = { tutor_id: string; timezone: string; verification_status: VerificationStatus };
  const dirById = new Map((dir.data ?? []).map((t: Dir) => [t.tutor_id, t]));
  const ownTz = new Map((own.data ?? []).map((t: { tutor_id: string; timezone: string }) => [t.tutor_id, t.timezone]));
  const ratingByBooking = new Map((reviews.data ?? []).map((r: { booking_id: string; rating: number }) => [r.booking_id, r.rating]));

  const bookings: BookingView[] = rows.map(({ subject, student_p, tutor_p, ...b }) => ({
    ...b,
    subject_name: subject?.name ?? 'Lesson',
    student: student_p ?? { id: b.student_id, full_name: 'Student', avatar_url: null },
    tutor: {
      ...(tutor_p ?? { id: b.tutor_id, full_name: 'Tutor', avatar_url: null }),
      timezone: dirById.get(b.tutor_id)?.timezone ?? ownTz.get(b.tutor_id) ?? 'Asia/Karachi',
      verification_status: dirById.get(b.tutor_id)?.verification_status ?? 'unsubmitted',
    },
    has_review: ratingByBooking.has(b.id),
    review_rating: ratingByBooking.get(b.id) ?? null,
  }));
  return { bookings };
}

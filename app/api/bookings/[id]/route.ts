import { NextResponse } from 'next/server';
import { fail, ok, parseBody, requireUser, dbError } from '@/lib/api';
import { bookingActionSchema } from '@/lib/validation/booking';
import type { Booking, BookingStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NEXT_STATUS: Record<'accept' | 'decline' | 'cancel' | 'complete', BookingStatus> = {
  accept: 'accepted',
  decline: 'declined',
  cancel: 'cancelled',
  complete: 'completed',
};

/**
 * PATCH /api/bookings/[id] { action } -> { booking }  (Feature 9)
 * The database trigger `enforce_booking_rules` is the real gatekeeper (who may do what, when);
 * these checks only turn its refusals into friendly messages before we even try.
 */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  if (!UUID.test(params.id)) return fail('not_found', 'Booking not found.', 404);
  const parsed = parseBody(bookingActionSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { supabase, user } = auth;
  const action = parsed.data.action;

  // RLS: only the booking's student or tutor can see it, so anyone else gets "not found".
  const { data: current, error: readError } = await supabase.from('bookings').select('*').eq('id', params.id).maybeSingle();
  if (readError) return dbError(readError);
  if (!current) return fail('not_found', 'Booking not found.', 404);
  const b = current as Booking;
  const isTutor = b.tutor_id === user.id;

  if ((action === 'accept' || action === 'decline') && !isTutor) {
    return fail('forbidden', 'Only the tutor can accept or decline a request.', 403);
  }
  if ((action === 'accept' || action === 'decline') && b.status !== 'pending') {
    return fail('validation', `This request is already ${b.status}.`, 400);
  }
  if (action === 'cancel' && !['pending', 'accepted'].includes(b.status)) {
    return fail('validation', `This booking is already ${b.status}.`, 400);
  }
  if (action === 'complete') {
    if (b.status !== 'accepted') return fail('validation', 'Only accepted lessons can be marked completed.', 400);
    if (Date.parse(b.ends_at) > Date.now()) {
      return fail('validation', 'You can mark the lesson completed after it ends.', 400);
    }
  }
  if (action === 'accept' && Date.parse(b.starts_at) <= Date.now()) {
    return fail('validation', 'This request has already started and can no longer be accepted.', 400);
  }

  const { data, error } = await supabase
    .from('bookings')
    .update({ status: NEXT_STATUS[action] })
    .eq('id', b.id)
    .select('*')
    .single();
  if (error) {
    if (error.code === '23P01') {
      return fail('conflict', 'This overlaps a lesson you already accepted, so it cannot be accepted.', 409);
    }
    return dbError(error);
  }
  return ok({ booking: data as Booking });
}

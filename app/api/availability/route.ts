import { NextResponse } from 'next/server';
import { dbError, ok, parseBody, requireRole } from '@/lib/api';
import { availabilityUpdateSchema } from '@/lib/validation/availability';

/** GET /api/availability → { slots: AvailabilitySlot[] } */
export async function GET(req: Request) {
  const auth = await requireRole(['tutor']);
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  const { data, error } = await supabase
    .from('availability_slots')
    .select('*')
    .eq('tutor_id', user.id);

  if (error) return dbError(error);
  return ok({ slots: data });
}

/** PUT /api/availability → replaces all slots for the tutor */
export async function PUT(req: Request) {
  const auth = await requireRole(['tutor']);
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  const parsed = parseBody(availabilityUpdateSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { slots } = parsed.data;

  // Use a transaction: delete all existing, insert new.
  const { error: delErr } = await supabase
    .from('availability_slots')
    .delete()
    .eq('tutor_id', user.id);
  if (delErr) return dbError(delErr);

  if (slots.length > 0) {
    const { error: insErr } = await supabase
      .from('availability_slots')
      .insert(slots.map((s) => ({
        tutor_id: user.id,
        day_of_week: s.day_of_week,
        start_time: s.start_time,
        end_time: s.end_time
      })));
    if (insErr) return dbError(insErr);
  }

  return ok({ slots });
}

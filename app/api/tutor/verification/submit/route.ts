import { NextResponse } from 'next/server';
import { dbError, fail, ok, requireRole } from '@/lib/api';
import type { Verification } from '@/lib/types';

/**
 * POST /api/tutor/verification/submit (tutor). Moves status unsubmitted|rejected -> pending via
 * the `submit_verification` RPC, which itself re-checks the required documents server-side (so a
 * tutor can never flip their own status without them, even by calling this directly).
 */
export async function POST() {
  const auth = await requireRole(['tutor']);
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  const { error: rpcErr } = await supabase.rpc('submit_verification');
  if (rpcErr) {
    if (rpcErr.message?.includes('required documents missing')) {
      return fail('validation', 'Upload all required documents before submitting.', 400);
    }
    return dbError(rpcErr);
  }

  const { data, error } = await supabase.from('verifications').select('*').eq('tutor_id', user.id).single();
  if (error) return dbError(error);
  return ok({ verification: data as Verification });
}

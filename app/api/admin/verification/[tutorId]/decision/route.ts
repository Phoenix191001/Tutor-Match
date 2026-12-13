import { NextResponse } from 'next/server';
import { dbError, fail, ok, parseBody, requireRole } from '@/lib/api';
import { decisionSchema } from '@/lib/validation/admin';
import type { Verification } from '@/lib/types';

/**
 * POST /api/admin/verification/[tutorId]/decision (admin). Sets status/note/reviewed_by/
 * reviewed_at directly (RLS allows admin updates on `verifications`); a DB trigger notifies the
 * tutor. Rejecting without a note is rejected by the schema before this ever touches the DB.
 */
export async function POST(req: Request, { params }: { params: { tutorId: string } }) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(decisionSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { supabase, user } = auth;
  const v = parsed.data;

  const { data, error } = await supabase
    .from('verifications')
    .update({
      status: v.decision,
      note: v.decision === 'rejected' ? v.note : null,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('tutor_id', params.tutorId)
    .select('*')
    .maybeSingle();
  if (error) return dbError(error);
  if (!data) return fail('not_found', 'That tutor was not found.', 404);

  return ok({ verification: data as Verification });
}

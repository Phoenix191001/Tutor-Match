import { NextResponse } from 'next/server';
import { dbError, fail, ok, requireRole } from '@/lib/api';

/**
 * DELETE /api/tutor/documents/[id] (tutor). Removes the metadata row, then the storage object
 * (own folder only, enforced by storage RLS). Blocked while verification is pending, so a tutor
 * cannot pull evidence out from under an in-progress review.
 */
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRole(['tutor']);
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  const { data: verification } = await supabase
    .from('verifications')
    .select('status')
    .eq('tutor_id', user.id)
    .maybeSingle();
  if (verification?.status === 'pending') {
    return fail('forbidden', 'Documents cannot be changed while your review is in progress.', 403);
  }

  const { data: doc, error: selErr } = await supabase
    .from('documents')
    .select('id, storage_path')
    .eq('id', params.id)
    .eq('tutor_id', user.id)
    .maybeSingle();
  if (selErr) return dbError(selErr);
  if (!doc) return fail('not_found', 'That document was not found.', 404);

  const { error: delErr } = await supabase.from('documents').delete().eq('id', doc.id);
  if (delErr) return dbError(delErr);

  await supabase.storage.from('verification-docs').remove([doc.storage_path]);

  return ok({});
}

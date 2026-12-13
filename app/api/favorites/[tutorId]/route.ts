import { NextResponse } from 'next/server';
import { dbError, fail, ok, requireRole } from '@/lib/api';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** POST /api/favorites/[tutorId] -> { favorited: true }  (saving twice is fine) */
export async function POST(_req: Request, { params }: { params: { tutorId: string } }) {
  const auth = await requireRole(['student', 'parent']);
  if (auth instanceof NextResponse) return auth;
  if (!UUID.test(params.tutorId)) return fail('validation', 'Unknown tutor.', 400);
  const { supabase, user } = auth;

  const { data: tutor, error: tutorError } = await supabase
    .from('tutor_directory')
    .select('tutor_id')
    .eq('tutor_id', params.tutorId)
    .maybeSingle();
  if (tutorError) return dbError(tutorError);
  if (!tutor) return fail('not_found', 'Tutor not found.', 404);

  const { error } = await supabase
    .from('favorites')
    .upsert({ student_id: user.id, tutor_id: params.tutorId }, { onConflict: 'student_id,tutor_id', ignoreDuplicates: true });
  if (error) return dbError(error);
  return ok({ favorited: true });
}

/** DELETE /api/favorites/[tutorId] -> { favorited: false } */
export async function DELETE(_req: Request, { params }: { params: { tutorId: string } }) {
  const auth = await requireRole(['student', 'parent']);
  if (auth instanceof NextResponse) return auth;
  if (!UUID.test(params.tutorId)) return fail('validation', 'Unknown tutor.', 400);
  const { supabase, user } = auth;

  const { error } = await supabase.from('favorites').delete().eq('student_id', user.id).eq('tutor_id', params.tutorId);
  if (error) return dbError(error);
  return ok({ favorited: false });
}

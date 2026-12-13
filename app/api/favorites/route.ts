import { NextResponse } from 'next/server';
import { dbError, ok, requireRole } from '@/lib/api';
import type { TutorDirectoryRow } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** GET /api/favorites -> { tutors } — the signed-in student's / parent's saved tutors (newest first). */
export async function GET() {
  const auth = await requireRole(['student', 'parent']);
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  const { data: favs, error } = await supabase
    .from('favorites')
    .select('tutor_id, created_at')
    .eq('student_id', user.id)
    .order('created_at', { ascending: false });
  if (error) return dbError(error);
  const ids = (favs ?? []).map((f: { tutor_id: string }) => f.tutor_id);
  if (ids.length === 0) return ok({ tutors: [] as TutorDirectoryRow[] });

  // Only published tutors come back from the view; keep the order the student saved them in.
  const { data: rows, error: viewError } = await supabase.from('tutor_directory').select('*').in('tutor_id', ids);
  if (viewError) return dbError(viewError);
  const byId = new Map((rows ?? []).map((r: TutorDirectoryRow) => [r.tutor_id, r]));
  return ok({ tutors: ids.map((id) => byId.get(id)).filter(Boolean) as TutorDirectoryRow[] });
}

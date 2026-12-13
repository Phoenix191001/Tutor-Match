import { NextResponse } from 'next/server';
import { dbError, fail, ok, requireRole } from '@/lib/api';
import type { Profile, TutorProfile, TutorDocument, Verification } from '@/lib/types';

/** GET /api/admin/verification/[tutorId] (admin) → { tutor, verification, documents (5-min signed urls) } */
export async function GET(_req: Request, { params }: { params: { tutorId: string } }) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const [tp, profile, verification, documents] = await Promise.all([
    supabase.from('tutor_profiles').select('*').eq('tutor_id', params.tutorId).maybeSingle(),
    supabase.from('profiles').select('id, full_name, avatar_url').eq('id', params.tutorId).maybeSingle(),
    supabase.from('verifications').select('*').eq('tutor_id', params.tutorId).maybeSingle(),
    supabase.from('documents').select('*').eq('tutor_id', params.tutorId).order('created_at', { ascending: false }),
  ]);
  if (tp.error) return dbError(tp.error);
  if (profile.error) return dbError(profile.error);
  if (verification.error) return dbError(verification.error);
  if (documents.error) return dbError(documents.error);
  if (!tp.data || !profile.data || !verification.data) return fail('not_found', 'That tutor was not found.', 404);

  const docs = documents.data as TutorDocument[];
  const withSignedUrls = await Promise.all(
    docs.map(async (doc) => {
      const { data: signed } = await supabase.storage
        .from('verification-docs')
        .createSignedUrl(doc.storage_path, 300);
      return { ...doc, signedUrl: signed?.signedUrl ?? '' };
    }),
  );

  return ok({
    tutor: { ...(tp.data as TutorProfile), full_name: (profile.data as Profile).full_name, avatar_url: (profile.data as Profile).avatar_url },
    verification: verification.data as Verification,
    documents: withSignedUrls,
  });
}

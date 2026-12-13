import { NextResponse } from 'next/server';
import { dbError, ok, requireRole } from '@/lib/api';
import type { Profile, TutorProfile, Verification, VerificationStatus } from '@/lib/types';

type QueueItem = {
  tutor: TutorProfile & { full_name: string; avatar_url: string | null };
  verification: Verification;
  documentCount: number;
};

/** GET /api/admin/verification?status=pending|verified|rejected|all&q= (admin) */
export async function GET(req: Request) {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;
  const url = new URL(req.url);
  const status = (url.searchParams.get('status') ?? 'pending') as VerificationStatus | 'all';
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();

  const [tutorsRes, profilesRes, verificationsRes, docsRes] = await Promise.all([
    supabase.from('tutor_profiles').select('*'),
    supabase.from('profiles').select('id, full_name, avatar_url'),
    supabase.from('verifications').select('*'),
    supabase.from('documents').select('tutor_id'),
  ]);
  if (tutorsRes.error) return dbError(tutorsRes.error);
  if (profilesRes.error) return dbError(profilesRes.error);
  if (verificationsRes.error) return dbError(verificationsRes.error);
  if (docsRes.error) return dbError(docsRes.error);

  const profileById = new Map((profilesRes.data as Profile[]).map((p) => [p.id, p]));
  const verificationByTutor = new Map(
    (verificationsRes.data as Verification[]).map((v) => [v.tutor_id, v]),
  );
  const docCountByTutor = new Map<string, number>();
  for (const d of docsRes.data as { tutor_id: string }[]) {
    docCountByTutor.set(d.tutor_id, (docCountByTutor.get(d.tutor_id) ?? 0) + 1);
  }

  const counts = { pending: 0, verified: 0, rejected: 0 };
  const items: QueueItem[] = [];
  for (const tp of tutorsRes.data as TutorProfile[]) {
    const verification = verificationByTutor.get(tp.tutor_id);
    const profile = profileById.get(tp.tutor_id);
    if (!verification || !profile) continue;
    if (verification.status === 'pending') counts.pending++;
    if (verification.status === 'verified') counts.verified++;
    if (verification.status === 'rejected') counts.rejected++;

    if (status !== 'all' && verification.status !== status) continue;
    if (q) {
      const haystack = `${profile.full_name} ${tp.city ?? ''}`.toLowerCase();
      if (!haystack.includes(q)) continue;
    }
    items.push({
      tutor: { ...tp, full_name: profile.full_name, avatar_url: profile.avatar_url },
      verification,
      documentCount: docCountByTutor.get(tp.tutor_id) ?? 0,
    });
  }

  items.sort((a, b) => (b.verification.submitted_at ?? '').localeCompare(a.verification.submitted_at ?? ''));

  return ok({ items, counts });
}

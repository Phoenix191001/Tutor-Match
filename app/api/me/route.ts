import { NextResponse } from 'next/server';
import { dbError, fail, ok, parseBody, requireUser } from '@/lib/api';
import type { Profile, TutorProfile, Verification } from '@/lib/types';
import { updateMeSchema } from '@/lib/validation/auth';

/** GET /api/me (signed in) → { profile, tutorProfile | null, verification | null } */
export async function GET() {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const { supabase, user, profile } = auth;

  let tutorProfile: TutorProfile | null = null;
  let verification: Verification | null = null;
  if (profile.role === 'tutor') {
    const [tp, v] = await Promise.all([
      supabase.from('tutor_profiles').select('*').eq('tutor_id', user.id).maybeSingle(),
      supabase.from('verifications').select('*').eq('tutor_id', user.id).maybeSingle(),
    ]);
    if (tp.error) return dbError(tp.error);
    if (v.error) return dbError(v.error);
    tutorProfile = tp.data as TutorProfile | null;
    verification = v.data as Verification | null;
  }
  return ok({ profile, tutorProfile, verification });
}

/** PATCH /api/me (signed in) { fullName?, country?, city?, avatarUrl? } → { profile } */
export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(updateMeSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { supabase, user } = auth;
  const { fullName, country, city, avatarUrl } = parsed.data;

  // An avatar may only point at this user's own folder in the public `avatars` bucket.
  if (avatarUrl) {
    const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${user.id}/`;
    if (!avatarUrl.startsWith(base)) return fail('validation', 'avatarUrl: Upload the photo again.', 400);
  }

  const patch: Partial<Pick<Profile, 'full_name' | 'country' | 'city' | 'avatar_url'>> = {};
  if (fullName !== undefined) patch.full_name = fullName;
  if (country !== undefined) patch.country = country || null;
  if (city !== undefined) patch.city = city || null;
  if (avatarUrl !== undefined) patch.avatar_url = avatarUrl;

  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', user.id)
    .select('*')
    .single();
  if (error) return dbError(error);
  return ok({ profile: data as Profile });
}

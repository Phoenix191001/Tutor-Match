import { NextResponse } from 'next/server';
import { dbError, fail, ok, parseBody, requireRole } from '@/lib/api';
import type { TutorProfile } from '@/lib/types';
import { computeCompleteness, tutorProfileSchema } from '@/lib/validation/profile';
import { loadTutorProfile } from './_lib/load';

/** GET /api/tutor/profile (tutor) → { tutorProfile, subjectIds, completeness } */
export async function GET() {
  const auth = await requireRole(['tutor']);
  if (auth instanceof NextResponse) return auth;
  try {
    const bundle = await loadTutorProfile(auth.supabase, auth.user.id, auth.profile.avatar_url);
    if (!bundle) return fail('not_found', 'Your tutor profile was not found.', 404);
    return ok(bundle);
  } catch (e) {
    return dbError(e as { code?: string; message?: string });
  }
}

/**
 * PUT /api/tutor/profile (tutor). Always writes the signed-in tutor's own rows (the id comes from
 * the session, never from the body), so a forged tutor_id is ignored; RLS enforces the same.
 * Publishing is only allowed at 100% completeness.
 */
export async function PUT(req: Request) {
  const auth = await requireRole(['tutor']);
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(tutorProfileSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { supabase, user, profile } = auth;
  const v = parsed.data;

  if (v.avatarUrl) {
    const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${user.id}/`;
    if (!v.avatarUrl.startsWith(base)) return fail('validation', 'avatarUrl: Upload the photo again.', 400);
  }

  // Every subject id must exist.
  if (v.subjectIds.length) {
    const { count, error } = await supabase
      .from('subjects')
      .select('id', { count: 'exact', head: true })
      .in('id', v.subjectIds);
    if (error) return dbError(error);
    if (count !== v.subjectIds.length) return fail('validation', 'subjectIds: Choose subjects from the list.', 400);
  }

  const row: Partial<TutorProfile> = {
    headline: v.headline,
    bio: v.bio,
    experience_years: v.experienceYears,
    hourly_fee: v.hourlyFee,
    currency: v.currency,
    levels: v.levels,
    teaching_mode: v.teachingMode,
    country: v.country,
    city: v.city,
    service_area: v.serviceArea,
    timezone: v.timezone,
    is_published: v.isPublished,
  };

  // Turning visibility ON requires 100% (computed from what is being saved). A profile that is
  // already published may be edited without being hidden; turning it OFF is always allowed.
  const { data: current, error: curErr } = await supabase
    .from('tutor_profiles')
    .select('is_published')
    .eq('tutor_id', user.id)
    .maybeSingle();
  if (curErr) return dbError(curErr);
  if (v.isPublished && !current?.is_published) {
    const { count: slots, error } = await supabase
      .from('availability_slots')
      .select('id', { count: 'exact', head: true })
      .eq('tutor_id', user.id);
    if (error) return dbError(error);
    const hasAvatar = v.avatarUrl !== undefined ? !!v.avatarUrl : !!profile.avatar_url;
    const c = computeCompleteness(row, v.subjectIds, hasAvatar, slots ?? 0);
    if (c.percent < 100) {
      return fail('validation', `isPublished: Finish your profile before publishing (${c.missing[0]}).`, 400);
    }
  }

  const { data: updated, error: upErr } = await supabase
    .from('tutor_profiles')
    .update(row)
    .eq('tutor_id', user.id)
    .select('tutor_id')
    .maybeSingle();
  if (upErr) return dbError(upErr);
  if (!updated) return fail('not_found', 'Your tutor profile was not found.', 404);

  // Replace subjects: delete, then insert the new set.
  const del = await supabase.from('tutor_subjects').delete().eq('tutor_id', user.id);
  if (del.error) return dbError(del.error);
  if (v.subjectIds.length) {
    const ins = await supabase
      .from('tutor_subjects')
      .insert(v.subjectIds.map((subject_id) => ({ tutor_id: user.id, subject_id })));
    if (ins.error) return dbError(ins.error);
  }

  const profilePatch: { full_name?: string; avatar_url?: string | null } = {};
  if (v.fullName !== undefined) profilePatch.full_name = v.fullName;
  if (v.avatarUrl !== undefined) profilePatch.avatar_url = v.avatarUrl;
  if (Object.keys(profilePatch).length) {
    const { error } = await supabase.from('profiles').update(profilePatch).eq('id', user.id);
    if (error) return dbError(error);
  }

  try {
    const avatar = v.avatarUrl !== undefined ? v.avatarUrl : profile.avatar_url;
    const bundle = await loadTutorProfile(supabase, user.id, avatar);
    return ok(bundle);
  } catch (e) {
    return dbError(e as { code?: string; message?: string });
  }
}

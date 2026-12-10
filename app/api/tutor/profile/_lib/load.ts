import type { SupabaseClient } from '@supabase/supabase-js';
import type { TutorProfile } from '@/lib/types';
import { computeCompleteness, type Completeness } from '@/lib/validation/profile';

export type TutorProfileBundle = {
  tutorProfile: TutorProfile;
  subjectIds: number[];
  completeness: Completeness;
};

/**
 * Loads the signed-in tutor's profile, subject ids and completeness (RLS: own rows only).
 * Shared by GET/PUT /api/tutor/profile and the /tutor server pages. Returns null if the
 * tutor row is missing; throws the Supabase error on a real database failure.
 */
export async function loadTutorProfile(
  supabase: SupabaseClient,
  tutorId: string,
  avatarUrl: string | null,
): Promise<TutorProfileBundle | null> {
  const [tp, subjects, slots] = await Promise.all([
    supabase.from('tutor_profiles').select('*').eq('tutor_id', tutorId).maybeSingle(),
    supabase.from('tutor_subjects').select('subject_id').eq('tutor_id', tutorId),
    supabase.from('availability_slots').select('id', { count: 'exact', head: true }).eq('tutor_id', tutorId),
  ]);
  if (tp.error) throw tp.error;
  if (subjects.error) throw subjects.error;
  if (slots.error) throw slots.error;
  if (!tp.data) return null;

  const tutorProfile = tp.data as TutorProfile;
  const subjectIds = (subjects.data ?? []).map((r) => r.subject_id as number).sort((a, b) => a - b);
  return {
    tutorProfile,
    subjectIds,
    completeness: computeCompleteness(tutorProfile, subjectIds, !!avatarUrl, slots.count ?? 0),
  };
}

import { TutorCard } from '@/components/search/TutorCard';
import { Reveal } from '@/components/ui/Reveal';
import { createClient } from '@/lib/supabase/server';
import type { TutorDirectoryRow } from '@/lib/types';

/** Six top-rated tutors whose documents were reviewed (server component, public view only). */
export async function FeaturedTutors() {
  const { data } = await createClient()
    .from('tutor_directory')
    .select('*')
    .eq('verification_status', 'verified')
    .order('rating_avg', { ascending: false })
    .order('rating_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(6);
  const tutors = (data ?? []) as TutorDirectoryRow[];
  if (tutors.length === 0) {
    return <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Tutors are setting up their profiles — check back soon.</p>;
  }
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {tutors.map((t, i) => (
        <li key={t.tutor_id}>
          <Reveal delay={i * 0.04} className="h-full">
            <TutorCard tutor={t} />
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

import type { Metadata } from 'next';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { TutorProfileForm } from '@/components/profile/TutorProfileForm';
import { loadTutorProfile } from '@/app/api/tutor/profile/_lib/load';
import { requirePageRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { Subject, VerificationStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Your profile', robots: { index: false } };

/** /tutor/profile — loads the tutor's data on the server, then hands it to the client form. */
export default async function TutorProfilePage() {
  const { user, profile } = await requirePageRole(['tutor'], '/tutor/profile');
  const supabase = createClient();

  const [bundle, subjects, slots, verification] = await Promise.all([
    loadTutorProfile(supabase, user.id, profile.avatar_url).catch(() => null),
    supabase.from('subjects').select('id, name').order('name'),
    supabase.from('availability_slots').select('id', { count: 'exact', head: true }).eq('tutor_id', user.id),
    supabase.from('verifications').select('status').eq('tutor_id', user.id).maybeSingle(),
  ]);

  if (!bundle || subjects.error) {
    return (
      <EmptyState
        title="We could not load your profile"
        description="Please try again in a moment."
        action={<Button href="/tutor/profile">Try again</Button>}
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Tutor"
        title="Your profile"
        description="This is what students see. Complete every section to appear in search."
        actions={
          <Button href={`/tutors/${user.id}`} variant="secondary">
            View public page
          </Button>
        }
      />
      <TutorProfileForm
        userId={user.id}
        initial={{
          tutorProfile: bundle.tutorProfile,
          subjectIds: bundle.subjectIds,
          fullName: profile.full_name,
          avatarUrl: profile.avatar_url,
        }}
        subjects={(subjects.data ?? []) as Subject[]}
        slotsCount={slots.count ?? 0}
        status={(verification.data?.status ?? 'unsubmitted') as VerificationStatus}
      />
    </div>
  );
}

import { Avatar } from '@/components/ui/Avatar';
import { Container } from '@/components/ui/Container';
import { VerifiedBadge } from '@/components/profile/VerifiedBadge';
import { TutorNav } from '@/components/profile/TutorNav';
import { requirePageRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { VerificationStatus } from '@/lib/types';

/** Tutor area shell: sidebar (avatar, name, badge, nav) on desktop; pill tabs on mobile. */
export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requirePageRole(['tutor'], '/tutor');
  const { data } = await createClient().from('verifications').select('status').eq('tutor_id', user.id).maybeSingle();
  const status = (data?.status ?? 'unsubmitted') as VerificationStatus;

  return (
    <Container className="py-6 sm:py-10">
      <div className="mb-6 lg:hidden">
        <TutorNav variant="pills" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft">
              <Avatar src={profile.avatar_url} name={profile.full_name || 'Tutor'} size="md" />
              <div className="min-w-0 space-y-1">
                <p className="truncate font-medium text-ink">{profile.full_name || 'Your name'}</p>
                <VerifiedBadge status={status} size="sm" />
              </div>
            </div>
            <TutorNav variant="sidebar" />
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}

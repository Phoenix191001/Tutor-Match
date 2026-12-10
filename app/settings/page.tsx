import type { Metadata } from 'next';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { AccountSettings } from '@/components/profile/AccountSettings';
import { requirePageRole } from '@/lib/auth';

export const metadata: Metadata = { title: 'Settings', robots: { index: false } };

/** /settings (any signed-in role). Middleware already sends signed-out visitors to /login?next=/settings. */
export default async function SettingsPage() {
  const { user, profile } = await requirePageRole(['student', 'parent', 'tutor', 'admin'], '/settings');
  return (
    <Container className="max-w-3xl py-10 sm:py-12">
      <PageHeader eyebrow="Account" title="Settings" description="Update your details, password and theme." />
      <div className="mt-8">
        <AccountSettings profile={profile} email={user.email ?? ''} />
      </div>
    </Container>
  );
}

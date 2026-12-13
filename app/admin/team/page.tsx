import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminTeam } from '@/components/admin/AdminTeam';
import { PageHeader } from '@/components/ui/PageHeader';
import { requirePageRole } from '@/lib/auth';

export const metadata: Metadata = { title: 'Manage admins', robots: { index: false } };

/** /admin/team — the super admin makes or removes admins. Other admins are sent back to the queue. */
export default async function AdminTeamPage() {
  const { user, profile } = await requirePageRole(['admin'], '/admin/team');
  if (!profile.is_super_admin) redirect('/admin/verification');

  return (
    <div>
      <PageHeader
        eyebrow="Super admin"
        title="Manage admins"
        description="Search for an account by email or name, then make it an admin or remove admin access. Only you can do this."
      />
      <AdminTeam currentUserId={user.id} />
    </div>
  );
}

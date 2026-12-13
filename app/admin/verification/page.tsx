import type { Metadata } from 'next';
import { Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { VerificationQueue } from '@/components/admin/VerificationQueue';
import { requirePageRole } from '@/lib/auth';

export const metadata: Metadata = { title: 'Verification queue', robots: { index: false } };

/** /admin/verification — tutor document review queue (admin only). */
export default async function AdminVerificationPage() {
  const { profile } = await requirePageRole(['admin'], '/admin/verification');

  return (
    <div>
      <PageHeader
        eyebrow={profile.is_super_admin ? 'Super admin' : 'Admin'}
        title="Verification queue"
        description="Review tutor documents and decide verification status."
        actions={
          profile.is_super_admin ? (
            <Button href="/admin/team" variant="secondary" leftIcon={<Users className="h-4 w-4" aria-hidden />}>
              Manage admins
            </Button>
          ) : undefined
        }
      />
      <VerificationQueue />
    </div>
  );
}

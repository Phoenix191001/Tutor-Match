import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/PageHeader';
import { VerificationQueue } from '@/components/admin/VerificationQueue';
import { requirePageRole } from '@/lib/auth';

export const metadata: Metadata = { title: 'Verification queue', robots: { index: false } };

/** /admin/verification — tutor document review queue (admin only). */
export default async function AdminVerificationPage() {
  await requirePageRole(['admin'], '/admin/verification');

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Verification queue" description="Review tutor documents and decide verification status." />
      <VerificationQueue />
    </div>
  );
}

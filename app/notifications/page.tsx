import type { Metadata } from 'next';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { NotificationsList } from '@/components/notifications/NotificationsList';
import { requirePageRole } from '@/lib/auth';

export const metadata: Metadata = { title: 'Notifications' };

/** /notifications — every signed-in role (M7). */
export default async function NotificationsPage() {
  await requirePageRole(['student', 'parent', 'tutor', 'admin'], '/notifications');
  return (
    <Container className="max-w-3xl py-8 sm:py-10">
      <PageHeader title="Notifications" description="Updates about your bookings, reviews and documents." />
      <NotificationsList />
    </Container>
  );
}

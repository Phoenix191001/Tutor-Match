import { Container } from '@/components/ui/Container';
import { DashboardNav } from '@/components/dashboard/DashboardNav';
import { requirePageRole } from '@/lib/auth';

/** Student / parent area: signed-in students and parents only (others are sent to their own home). */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requirePageRole(['student', 'parent'], '/dashboard');
  return (
    <Container className="py-8 sm:py-10">
      <DashboardNav />
      {children}
    </Container>
  );
}

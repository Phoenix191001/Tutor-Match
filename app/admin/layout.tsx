import { Container } from '@/components/ui/Container';
import { requirePageRole } from '@/lib/auth';

/** Admin area shell: admins only, with the same page width and padding as the other areas. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePageRole(['admin'], '/admin');
  return <Container className="py-8 sm:py-10">{children}</Container>;
}

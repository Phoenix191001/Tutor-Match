import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { requirePageRole } from '@/lib/auth';

/** BASIC tutor area layout (owner: Saad). Task S3 replaces it with the sidebar layout. */
export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  await requirePageRole(['tutor'], '/tutor');
  const links = [
    ['/tutor', 'Overview'],
    ['/tutor/profile', 'Profile'],
    ['/tutor/documents', 'Documents'],
    ['/tutor/availability', 'Availability'],
    ['/tutor/requests', 'Requests'],
    ['/tutor/reviews', 'Reviews'],
  ];
  return (
    <Container className="py-8">
      <nav aria-label="Tutor" className="mb-8 flex gap-2 overflow-x-auto">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-sm hover:bg-surface-2">
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </Container>
  );
}

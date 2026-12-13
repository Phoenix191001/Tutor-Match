import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Logo } from './Navbar';

const LINKS = [
  { href: '/tutors', label: 'Find a tutor' },
  { href: '/register?role=tutor', label: 'Become a tutor' },
  { href: '/subjects', label: 'Subjects' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/how-it-works#faq', label: 'Help' },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-surface-2 pb-24 pt-10 md:pb-10">
      <Container className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <Logo />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-muted transition-colors hover:text-primary">
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="text-xs text-muted">© {new Date().getFullYear()} TutorMatch</p>
      </Container>
      <Container className="mt-8 border-t border-line pt-6">
        <p className="max-w-3xl text-xs leading-relaxed text-muted">
          Verification on TutorMatch means an admin reviewed a tutor&apos;s submitted identity, qualification and
          police-certificate documents. It is a document review, not a government background check. · Web
          Technologies semester project.
        </p>
      </Container>
    </footer>
  );
}

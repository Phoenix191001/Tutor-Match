import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Logo } from './Navbar';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-surface-2/60 pb-24 pt-10 md:pb-10">
      <Container className="grid gap-8 md:grid-cols-3">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted">Find. Verify. Learn. Book trusted tutors in Pakistan and abroad.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
          <Link href="/tutors" className="text-muted hover:text-ink">Find a tutor</Link>
          <Link href="/register?role=tutor" className="text-muted hover:text-ink">Become a tutor</Link>
          <Link href="/#how-it-works" className="text-muted hover:text-ink">How it works</Link>
        </nav>
        <p className="text-xs leading-relaxed text-muted">
          Verification on TutorMatch means an admin reviewed a tutor&apos;s submitted identity, qualification and
          police-certificate documents. It is a document review, not a government background check.
        </p>
      </Container>
      <Container className="mt-8 text-xs text-muted">© {new Date().getFullYear()} TutorMatch · Web Technologies semester project</Container>
    </footer>
  );
}

import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';
import NotificationBell from '@/components/notifications/NotificationBell';
import { getCurrentUser, homeForRole } from '@/lib/auth';

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 text-xl font-semibold tracking-tight text-ink"
      aria-label="TutorMatch home"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-ink shadow-soft">
        <BookOpen className="h-5 w-5" aria-hidden />
      </span>
      <span>
        Tutor<span className="text-primary">Match</span>
      </span>
    </Link>
  );
}

const NAV = [
  { href: '/tutors', label: 'Find a tutor' },
  { href: '/subjects', label: 'Subjects' },
  { href: '/how-it-works', label: 'How it works' },
];

export async function Navbar() {
  const current = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-surface/85 backdrop-blur-md">
      <Container className="flex h-[4.5rem] items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              target="_blank"
              rel="noopener"
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-primary"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {current ? (
            <>
              <NotificationBell />
              <UserMenu
                name={current.profile.full_name}
                avatarUrl={current.profile.avatar_url}
                role={current.profile.role}
                homeHref={homeForRole(current.profile.role)}
                isSuperAdmin={current.profile.role === 'admin' && current.profile.is_super_admin === true}
              />
            </>
          ) : (
            <>
              <Button href="/login" variant="ghost" size="sm" className="hidden text-primary sm:inline-flex">
                Log in
              </Button>
              <Button
                href="/register?role=tutor"
                variant="secondary"
                size="sm"
                className="hidden text-primary lg:inline-flex"
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}
              >
                Become a tutor
              </Button>
              <Button href="/register" variant="primary" size="sm">
                Sign up
              </Button>
            </>
          )}
        </div>
      </Container>
    </header>
  );
}

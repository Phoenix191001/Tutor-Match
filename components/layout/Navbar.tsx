import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';
import NotificationBell from '@/components/notifications/NotificationBell';
import { getCurrentUser, homeForRole } from '@/lib/auth';

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-xl text-ink" aria-label="TutorMatch home">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-ink">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 7h14" />
          <path d="M12 7v11" />
        </svg>
      </span>
      TutorMatch
    </Link>
  );
}

export async function Navbar() {
  const current = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/80 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            <Link href="/tutors" className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:text-ink">
              Find tutors
            </Link>
            <Link href="/#how-it-works" className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:text-ink">
              How it works
            </Link>
          </nav>
        </div>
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
              />
            </>
          ) : (
            <>
              <Button href="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
                Log in
              </Button>
              <Button href="/register" variant="accent" size="sm">
                Sign up
              </Button>
            </>
          )}
        </div>
      </Container>
    </header>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarClock, FileCheck2, Inbox, LayoutDashboard, Star, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/tutor', label: 'Overview', icon: LayoutDashboard },
  { href: '/tutor/profile', label: 'Profile', icon: UserRound },
  { href: '/tutor/documents', label: 'Documents', icon: FileCheck2 },
  { href: '/tutor/availability', label: 'Availability', icon: CalendarClock },
  { href: '/tutor/requests', label: 'Requests', icon: Inbox },
  { href: '/tutor/reviews', label: 'Reviews', icon: Star },
];

function isActive(path: string, href: string) {
  return href === '/tutor' ? path === '/tutor' : path === href || path.startsWith(href + '/');
}

/** Tutor-area navigation: vertical list on desktop, horizontally scrollable pills on mobile. */
export function TutorNav({ variant }: { variant: 'sidebar' | 'pills' }) {
  const path = usePathname();

  if (variant === 'pills') {
    return (
      <nav aria-label="Tutor area" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6">
        {LINKS.map(({ href, label }) => {
          const active = isActive(path, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
                active ? 'border-primary bg-primary text-primary-ink' : 'border-line bg-surface text-ink hover:bg-surface-2',
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Tutor area" className="space-y-1">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = isActive(path, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
              active ? 'bg-primary/10 font-medium text-primary' : 'text-muted hover:bg-surface-2 hover:text-ink',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutDashboard, Search, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MobileTabBar({ dashboardHref, signedIn }: { dashboardHref: string; signedIn: boolean }) {
  const pathname = usePathname();
  const tabs = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/tutors', label: 'Find', icon: Search },
    ...(signedIn
      ? [
          { href: dashboardHref, label: 'Dashboard', icon: LayoutDashboard },
          { href: '/settings', label: 'Account', icon: UserRound },
        ]
      : [{ href: '/login', label: 'Log in', icon: UserRound }]),
  ];
  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={label} className="flex-1">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
                  active ? 'text-primary' : 'text-muted',
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

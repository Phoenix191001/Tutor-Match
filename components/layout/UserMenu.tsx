'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as Popover from '@radix-ui/react-popover';
import { LayoutDashboard, LogOut, Settings, Users } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import type { UserRole } from '@/lib/types';

export function UserMenu({
  name,
  avatarUrl,
  role,
  homeHref,
  isSuperAdmin = false,
}: {
  name: string;
  avatarUrl: string | null;
  role: UserRole;
  homeHref: string;
  isSuperAdmin?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setOpen(false);
    router.replace('/');
    router.refresh();
  }

  const item =
    'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60';

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label="Account menu"
        className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        <Avatar name={name || 'Account'} src={avatarUrl} size="sm" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="z-50 w-60 rounded-2xl border border-line bg-surface p-2 shadow-lift data-[state=open]:animate-fade-in"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-medium text-ink">{name || 'Your account'}</p>
            <Badge tone={isSuperAdmin ? 'accent' : 'primary'} className="mt-1 capitalize">
              {isSuperAdmin ? 'Super admin' : role}
            </Badge>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link href={homeHref} className={item} onClick={() => setOpen(false)}>
            <LayoutDashboard className="h-4 w-4" /> {role === 'admin' ? 'Admin panel' : 'Dashboard'}
          </Link>
          {isSuperAdmin && (
            <Link href="/admin/team" className={item} onClick={() => setOpen(false)}>
              <Users className="h-4 w-4" /> Manage admins
            </Link>
          )}
          <Link href="/settings" className={item} onClick={() => setOpen(false)}>
            <Settings className="h-4 w-4" /> Settings
          </Link>
          <button type="button" onClick={logout} className={item}>
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

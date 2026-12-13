'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as Popover from '@radix-ui/react-popover';
import { Bell } from 'lucide-react';
import { NotificationIcon } from '@/components/notifications/NotificationIcon';
import { api } from '@/lib/fetcher';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { NotificationRow } from '@/lib/types';

type Data = { notifications: NotificationRow[]; unreadCount: number };
const POLL_MS = 30_000;

/**
 * Bell with unread badge + popover of the latest 6 notifications (M7). Default export, no props
 * (shared contract — the kit Navbar renders it for signed-in users). Polls every 30 s while the tab is visible.
 */
export default function NotificationBell() {
  const router = useRouter();
  const [data, setData] = React.useState<Data | null>(null);
  const [open, setOpen] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      setData(await api<Data>('/api/notifications'));
    } catch {
      /* keep the last known state; the bell is not critical */
    }
  }, []);

  React.useEffect(() => {
    load();
    const tick = () => {
      if (document.visibilityState === 'visible') load();
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [load]);

  const markRead = async (ids?: string[]) => {
    if (!data) return;
    const now = new Date().toISOString();
    const before = data;
    const newlyRead = ids ? data.notifications.filter((n) => ids.includes(n.id) && !n.read_at).length : data.unreadCount;
    setData({
      notifications: data.notifications.map((n) => (!ids || ids.includes(n.id) ? { ...n, read_at: n.read_at ?? now } : n)),
      unreadCount: Math.max(0, data.unreadCount - newlyRead),
    }); // optimistic
    try {
      const { unreadCount } = await api<{ unreadCount: number }>('/api/notifications/read', { json: ids ? { ids } : {} });
      setData((d) => (d ? { ...d, unreadCount } : d));
    } catch {
      setData(before);
    }
  };

  const unread = data?.unreadCount ?? 0;
  const latest = (data?.notifications ?? []).slice(0, 6);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <Bell className="h-5 w-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface shadow-lift focus:outline-none"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-display text-lg text-ink">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={() => markRead()} className="text-sm font-medium text-primary hover:underline">
                Mark all read
              </button>
            )}
          </div>
          {latest.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {latest.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!n.read_at) markRead([n.id]);
                      setOpen(false);
                      if (n.link) router.push(n.link);
                    }}
                    className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-surface-2', !n.read_at && 'bg-primary/5')}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <NotificationIcon type={n.type} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-sm font-medium text-ink">
                        {n.title}
                        {!n.read_at && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="unread" />}
                      </span>
                      {n.body && <span className="block truncate text-sm text-muted">{n.body}</span>}
                      <span className="block text-xs text-muted">{timeAgo(n.created_at)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block rounded-b-2xl border-t border-line px-4 py-3 text-center text-sm font-medium text-primary hover:bg-surface-2"
          >
            See all
          </Link>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

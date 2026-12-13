'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { BellOff, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { NotificationIcon } from '@/components/notifications/NotificationIcon';
import { api, ApiError } from '@/lib/fetcher';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { NotificationRow } from '@/lib/types';

/** Full notifications list with All / Unread filter and "Mark all read" (M7). */
export function NotificationsList() {
  const router = useRouter();
  const [filter, setFilter] = React.useState<'all' | 'unread'>('all');
  const [items, setItems] = React.useState<NotificationRow[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    setError(null);
    api<{ notifications: NotificationRow[] }>('/api/notifications')
      .then((d) => setItems(d.notifications))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load notifications.'));
  }, []);
  React.useEffect(load, [load]);

  const markRead = async (ids?: string[]) => {
    const before = items;
    const now = new Date().toISOString();
    setItems((list) => (list ?? []).map((n) => (!ids || ids.includes(n.id) ? { ...n, read_at: n.read_at ?? now } : n)));
    try {
      await api('/api/notifications/read', { json: ids ? { ids } : {} });
      if (!ids) toast.success('All caught up');
      router.refresh();
    } catch (err) {
      setItems(before);
      toast.error(err instanceof ApiError ? err.message : 'Could not update. Please try again.');
    }
  };

  const shown = (items ?? []).filter((n) => filter === 'all' || !n.read_at);
  const unread = (items ?? []).filter((n) => !n.read_at).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          options={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: `Unread${unread ? ` (${unread})` : ''}` },
          ]}
          value={filter}
          onChange={(v) => setFilter(v as 'all' | 'unread')}
        />
        <Button variant="secondary" size="sm" disabled={!unread} onClick={() => markRead()} leftIcon={<CheckCheck className="h-4 w-4" />}>
          Mark all read
        </Button>
      </div>

      {error ? (
        <p role="alert" className="rounded-2xl border border-danger/30 bg-danger/5 p-5 text-sm text-ink">
          {error}{' '}
          <button type="button" onClick={load} className="font-medium text-primary underline">
            Try again
          </button>
        </p>
      ) : !items ? (
        <div className="space-y-2" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <EmptyState
          icon={<BellOff className="h-6 w-6" />}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Booking updates and reviews will show up here."
        />
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {shown.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (!n.read_at) markRead([n.id]);
                    if (n.link) router.push(n.link);
                  }}
                  className={cn('flex w-full gap-3 p-4 text-left hover:bg-surface-2', !n.read_at && 'bg-primary/5')}
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <NotificationIcon type={n.type} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium text-ink">
                      {n.title}
                      {!n.read_at && <span className="h-2 w-2 rounded-full bg-accent" aria-label="unread" />}
                    </span>
                    {n.body && <span className="block text-sm text-muted">{n.body}</span>}
                  </span>
                  <span className="shrink-0 text-xs text-muted">{timeAgo(n.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

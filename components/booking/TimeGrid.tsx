'use client';

import { formatInTimeZone } from 'date-fns-tz';
import { Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';

/** Free start times as buttons, shown in the VIEWER's timezone. */
export function TimeGrid({
  slots,
  loading,
  error,
  viewerTz,
  value,
  onChange,
  onRetry,
}: {
  slots: { startsAt: string }[] | null;
  loading: boolean;
  error: string | null;
  viewerTz: string;
  value: string | null;
  onChange: (iso: string) => void;
  onRetry: () => void;
}) {
  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-ink">
        {error}{' '}
        <button type="button" onClick={onRetry} className="font-medium text-primary underline">
          Try again
        </button>
      </div>
    );
  }
  if (loading && !slots) {
    return (
      <div className="grid grid-cols-3 gap-2" aria-busy="true" aria-label="Loading times">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-11" />
        ))}
      </div>
    );
  }
  if (!slots || slots.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-dashed border-line p-4 text-sm text-muted">
        <Clock className="h-4 w-4" aria-hidden />
        No free times on this day — try another date.
      </p>
    );
  }
  return (
    <div
      role="radiogroup"
      aria-label="Choose a start time"
      aria-busy={loading}
      className={cn('grid grid-cols-3 gap-2 transition-opacity', loading && 'opacity-60')}
    >
      {slots.map((s) => {
        const selected = s.startsAt === value;
        return (
          <button
            key={s.startsAt}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(s.startsAt)}
            className={cn(
              'h-11 rounded-xl border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
              selected ? 'border-primary bg-primary text-primary-ink' : 'border-line bg-surface text-ink hover:border-primary',
            )}
          >
            {formatInTimeZone(new Date(s.startsAt), viewerTz, 'h:mm a')}
          </button>
        );
      })}
    </div>
  );
}

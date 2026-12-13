'use client';

import * as React from 'react';
import { CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import { weekdayOf } from '@/lib/booking-rules';

const DAY = 24 * 60 * 60 * 1000;
export function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}
const label = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en', { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));

/**
 * Next 14 days (in the tutor's calendar) as a scrollable strip. A dot marks days the tutor has
 * weekly availability; other days are greyed out. "More dates" opens a date picker up to `maxDate`.
 */
export function DayStrip({
  today,
  maxDate,
  value,
  weekdays,
  onChange,
}: {
  today: string;
  maxDate: string;
  value: string;
  weekdays: number[] | null;
  onChange: (date: string) => void;
}) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const inStrip = days.includes(value);
  const selectedRef = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [value]);

  return (
    <div className="space-y-2">
      {/* contain:inline-size stops the 14 days from widening the page's grid column on phones;
          the strip scrolls sideways inside its own box instead. */}
      <div
        className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2 [contain:inline-size]"
        role="listbox"
        aria-label="Choose a day"
      >
        {days.map((d) => {
          const open = weekdays === null || weekdays.includes(weekdayOf(d));
          const selected = d === value;
          return (
            <button
              key={d}
              ref={selected ? selectedRef : undefined}
              type="button"
              role="option"
              aria-selected={selected}
              aria-disabled={!open}
              disabled={!open}
              onClick={() => onChange(d)}
              aria-label={`${label(d, { weekday: 'long', day: 'numeric', month: 'long' })}${open ? '' : ' (no availability)'}`}
              className={cn(
                'flex min-h-[64px] w-14 shrink-0 snap-start flex-col items-center justify-center gap-0.5 rounded-xl border text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
                selected
                  ? 'border-primary bg-primary text-primary-ink'
                  : open
                    ? 'border-line bg-surface text-ink hover:border-primary'
                    : 'cursor-not-allowed border-line bg-surface-2 text-muted/60',
              )}
            >
              <span className="text-[11px] uppercase tracking-wide opacity-80">
                {d === today ? 'Today' : label(d, { weekday: 'short' })}
              </span>
              <span className="text-base font-semibold">{label(d, { day: 'numeric' })}</span>
              <span
                aria-hidden
                className={cn('h-1 w-1 rounded-full', open ? (selected ? 'bg-primary-ink' : 'bg-primary') : 'bg-transparent')}
              />
            </button>
          );
        })}
      </div>
      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-medium text-primary">
        <CalendarDays className="h-4 w-4" aria-hidden />
        {inStrip ? 'More dates' : label(value, { weekday: 'short', day: 'numeric', month: 'short' })}
        <input
          type="date"
          min={today}
          max={maxDate}
          value={value}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="h-9 rounded-lg border border-line bg-surface px-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
          aria-label="Pick another date"
        />
      </label>
    </div>
  );
}

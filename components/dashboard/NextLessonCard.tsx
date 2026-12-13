'use client';

import * as React from 'react';
import Link from 'next/link';
import { formatInTimeZone } from 'date-fns-tz';
import { CalendarClock, MapPin, Monitor } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import type { BookingView } from '@/lib/bookings';

/** "Starts in 1 day 3 h" / "Starts in 25 min" / "Happening now" */
export function countdown(startIso: string, endIso: string, now: number): string {
  const start = Date.parse(startIso);
  if (now >= start && now < Date.parse(endIso)) return 'Happening now';
  const mins = Math.max(0, Math.round((start - now) / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `Starts in ${d} day${d > 1 ? 's' : ''}${h ? ` ${h} h` : ''}`;
  if (h > 0) return `Starts in ${h} h${m ? ` ${m} min` : ''}`;
  return `Starts in ${m} min`;
}

/** The student's next accepted lesson with a live countdown (updates every minute). */
export function NextLessonCard({ booking: b }: { booking: BookingView }) {
  const [now, setNow] = React.useState(() => Date.now());
  const [tz, setTz] = React.useState(b.tutor.timezone);
  React.useEffect(() => {
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || b.tutor.timezone);
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, [b.tutor.timezone]);

  return (
    <Card className="overflow-hidden">
      <div className="bg-primary px-5 py-3 text-sm font-medium text-primary-ink">
        <CalendarClock className="mr-2 inline h-4 w-4" aria-hidden />
        <span aria-live="polite">{countdown(b.starts_at, b.ends_at, now)}</span>
      </div>
      <div className="flex items-center gap-4 p-5">
        <Avatar name={b.tutor.full_name} src={b.tutor.avatar_url} size="lg" />
        <div className="min-w-0 space-y-1">
          <p className="font-display text-xl text-ink">{b.subject_name}</p>
          <p className="text-sm text-ink">
            with{' '}
            <Link href={`/tutors/${b.tutor_id}`} className="font-medium hover:text-primary">
              {b.tutor.full_name}
            </Link>
          </p>
          <p className="text-sm text-muted">{formatInTimeZone(new Date(b.starts_at), tz, 'EEEE d MMMM, h:mm a')}</p>
          <p className="inline-flex items-center gap-1 text-sm text-muted">
            {b.mode === 'online' ? <Monitor className="h-4 w-4" aria-hidden /> : <MapPin className="h-4 w-4" aria-hidden />}
            {b.mode === 'online'
              ? 'Online — your tutor will share the meeting link.'
              : 'In person — confirm the meeting place with your tutor.'}
          </p>
        </div>
      </div>
    </Card>
  );
}

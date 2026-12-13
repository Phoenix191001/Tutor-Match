import type { Metadata } from 'next';
import Link from 'next/link';
import { formatInTimeZone } from 'date-fns-tz';
import { Bell, CalendarCheck, CalendarClock, GraduationCap, Hourglass, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { NextLessonCard } from '@/components/dashboard/NextLessonCard';
import { ReviewPrompt } from '@/components/reviews/ReviewPrompt';
import { requirePageRole } from '@/lib/auth';
import { bookingTab, listBookings } from '@/lib/bookings';
import { createClient } from '@/lib/supabase/server';
import { timeAgo } from '@/lib/format';
import type { NotificationRow } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Dashboard' };

function greeting(tz: string) {
  const hour = Number(formatInTimeZone(new Date(), tz, 'H'));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

/** /dashboard — student / parent overview (Feature 9): next lesson, quick stats, recent notifications. */
export default async function DashboardPage() {
  const { user, profile } = await requirePageRole(['student', 'parent'], '/dashboard');
  const supabase = createClient();
  const [result, notes] = await Promise.all([
    listBookings(supabase, user.id, { role: 'student' }),
    supabase
      .from('notifications')
      .select('id, title, body, link, read_at, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(3),
  ]);
  const bookings = result.bookings ?? [];
  const upcoming = bookings.filter((b) => bookingTab(b, 'student') === 'upcoming').sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const pending = bookings.filter((b) => bookingTab(b, 'student') === 'pending');
  const completed = bookings.filter((b) => b.status === 'completed');
  const toReview = completed
    .filter((b) => !b.has_review)
    .sort((a, b) => Date.parse(b.ends_at) - Date.parse(a.ends_at))[0];
  const firstName = profile.full_name.split(' ')[0] || 'there';
  const notifications = (notes.data ?? []) as Pick<NotificationRow, 'id' | 'title' | 'body' | 'link' | 'read_at' | 'created_at'>[];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted">{greeting('Asia/Karachi')},</p>
          <h1 className="font-display text-3xl text-ink sm:text-4xl">{firstName}</h1>
        </div>
        <Button href="/tutors" variant="accent" leftIcon={<Search className="h-4 w-4" />}>
          Find a tutor
        </Button>
      </div>

      {result.error && (
        <p role="alert" className="rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-ink">
          We couldn&apos;t load your lessons. Please refresh the page.
        </p>
      )}

      {toReview && <ReviewPrompt booking={toReview} />}

      <section aria-labelledby="next-lesson" className="space-y-3">
        <h2 id="next-lesson" className="font-display text-xl text-ink">Next lesson</h2>
        {upcoming[0] ? (
          <NextLessonCard booking={upcoming[0]} />
        ) : (
          <EmptyState
            icon={<CalendarClock className="h-6 w-6" />}
            title="No lessons booked yet"
            description={pending.length ? 'Your requests are waiting for a tutor to accept.' : 'Find a tutor and request your first lesson.'}
            action={
              <Button href={pending.length ? '/dashboard/bookings?tab=pending' : '/tutors'}>
                {pending.length ? 'See pending requests' : 'Find a tutor'}
              </Button>
            }
          />
        )}
      </section>

      <section aria-label="Your numbers" className="grid gap-4 sm:grid-cols-3">
        <Link href="/dashboard/bookings" className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
          <StatCard label="Upcoming" value={upcoming.length} icon={<CalendarCheck className="h-5 w-5" />} />
        </Link>
        <Link href="/dashboard/bookings?tab=pending" className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
          <StatCard label="Pending" value={pending.length} icon={<Hourglass className="h-5 w-5" />} />
        </Link>
        <Link href="/dashboard/bookings?tab=past" className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
          <StatCard label="Completed" value={completed.length} icon={<GraduationCap className="h-5 w-5" />} />
        </Link>
      </section>

      <section aria-labelledby="recent-notes" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="recent-notes" className="font-display text-xl text-ink">Recent updates</h2>
          <Link href="/notifications" className="text-sm font-medium text-primary hover:underline">
            See all
          </Link>
        </div>
        {notifications.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-5 text-sm text-muted">
            No updates yet. When a tutor answers your request you&apos;ll see it here.
          </p>
        ) : (
          <Card>
            <ul className="divide-y divide-line">
              {notifications.map((n) => (
                <li key={n.id}>
                  <Link href={n.link ?? '/dashboard/bookings'} className="flex gap-3 p-4 hover:bg-surface-2">
                    <Bell className={n.read_at ? 'mt-0.5 h-4 w-4 text-muted' : 'mt-0.5 h-4 w-4 text-primary'} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink">{n.title}</span>
                      {n.body && <span className="block truncate text-sm text-muted">{n.body}</span>}
                    </span>
                    <span className="shrink-0 text-xs text-muted">{timeAgo(n.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}

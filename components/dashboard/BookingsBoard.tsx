'use client';

import * as React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarClock, CalendarX2, Clock, GraduationCap, History, Inbox, RefreshCw, Search, Star, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { TabPanel, Tabs } from '@/components/ui/Tabs';
import { BookingCard, type BookingAction } from '@/components/dashboard/BookingCard';
import { ReviewDialog } from '@/components/reviews/ReviewDialog';
import { api, ApiError } from '@/lib/fetcher';
import { bookingTab, type BookingView } from '@/lib/bookings';
import type { Booking, BookingStatus } from '@/lib/types';

const NEXT: Record<BookingAction, BookingStatus> = {
  accept: 'accepted',
  decline: 'declined',
  cancel: 'cancelled',
  complete: 'completed',
};
const DONE_TOAST: Record<BookingAction, string> = {
  accept: 'Request accepted',
  decline: 'Request declined',
  cancel: 'Booking cancelled',
  complete: 'Lesson marked completed',
};

type TabDef = { value: string; label: string; empty: { icon: React.ReactNode; title: string; description: string } };
const TABS: Record<'student' | 'tutor', TabDef[]> = {
  student: [
    { value: 'upcoming', label: 'Upcoming', empty: { icon: <CalendarClock className="h-6 w-6" />, title: 'No upcoming lessons', description: 'Accepted lessons appear here.' } },
    { value: 'pending', label: 'Pending', empty: { icon: <Inbox className="h-6 w-6" />, title: 'No pending requests', description: 'Requests waiting for a tutor’s answer appear here.' } },
    { value: 'past', label: 'Past', empty: { icon: <History className="h-6 w-6" />, title: 'No past lessons yet', description: 'Finished lessons appear here.' } },
    { value: 'cancelled', label: 'Cancelled', empty: { icon: <CalendarX2 className="h-6 w-6" />, title: 'Nothing cancelled', description: 'Cancelled and declined bookings appear here.' } },
  ],
  tutor: [
    { value: 'pending', label: 'Pending', empty: { icon: <Inbox className="h-6 w-6" />, title: 'No new requests', description: 'When a student requests a lesson it appears here.' } },
    { value: 'upcoming', label: 'Upcoming', empty: { icon: <CalendarClock className="h-6 w-6" />, title: 'No upcoming lessons', description: 'Lessons you accept appear here.' } },
    { value: 'history', label: 'History', empty: { icon: <History className="h-6 w-6" />, title: 'No history yet', description: 'Past, declined and cancelled lessons appear here.' } },
  ],
};

const overlaps = (a: Booking, b: Booking) =>
  Date.parse(a.starts_at) < Date.parse(b.ends_at) && Date.parse(b.starts_at) < Date.parse(a.ends_at);

/**
 * Tabbed list of bookings with optimistic status changes (Feature 9).
 * Used by /tutor/requests (perspective "tutor") and /dashboard/bookings (perspective "student").
 * The selected tab lives in `?tab=`. Server data arrives as `initial`; "Refresh" reloads from GET /api/bookings.
 */
export function BookingsBoard({
  initial,
  perspective,
  renderExtraActions,
}: {
  initial: BookingView[];
  perspective: 'student' | 'tutor';
  renderExtraActions?: (b: BookingView) => React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reduce = useReducedMotion();
  const tabs = TABS[perspective];
  const requested = searchParams.get('tab');
  const tab = tabs.some((t) => t.value === requested) ? (requested as string) : tabs[0].value;

  const [bookings, setBookings] = React.useState(initial);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [viewerTz, setViewerTz] = React.useState('Asia/Karachi');
  React.useEffect(() => setViewerTz(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi'), []);
  React.useEffect(() => setBookings(initial), [initial]);

  const groups = React.useMemo(() => {
    const g: Record<string, BookingView[]> = Object.fromEntries(tabs.map((t) => [t.value, []]));
    for (const b of bookings) g[bookingTab(b, perspective)]?.push(b);
    for (const [k, list] of Object.entries(g)) {
      const newestFirst = k === 'past' || k === 'history' || k === 'cancelled';
      list.sort((a, b) => (newestFirst ? -1 : 1) * (Date.parse(a.starts_at) - Date.parse(b.starts_at)));
    }
    return g;
  }, [bookings, perspective, tabs]);

  // Reviews (Feature 10): "Leave a review" on completed, unreviewed lessons (student view only).
  const [reviewing, setReviewing] = React.useState<BookingView | null>(null);
  const markReviewed = (id: string, rating: number) =>
    setBookings((list) =>
      list.map((x) => (x.id === id ? { ...x, has_review: true, review_rating: rating || x.review_rating } : x)),
    );
  const extraActions = (b: BookingView) => (
    <>
      {renderExtraActions?.(b)}
      {perspective === 'student' && b.status === 'completed' && !b.has_review && (
        <Button size="sm" variant="accent" onClick={() => setReviewing(b)} leftIcon={<Star className="h-4 w-4" />}>
          Leave a review
        </Button>
      )}
    </>
  );

  // "Your lesson history" summary for the Past tab, derived from the list.
  const completed = bookings.filter((b) => b.status === 'completed');
  const history = {
    lessons: completed.length,
    hours: Math.round((completed.reduce((m, b) => m + (Date.parse(b.ends_at) - Date.parse(b.starts_at)), 0) / 3_600_000) * 10) / 10,
    tutors: new Set(completed.map((b) => b.tutor_id)).size,
  };

  const accepted = bookings.filter((b) => b.status === 'accepted');
  const conflicts = (b: BookingView) => b.status === 'pending' && accepted.some((a) => a.id !== b.id && overlaps(a, b));

  const setTab = (value: string) => {
    const next = new URLSearchParams(window.location.search);
    if (value === tabs[0].value) next.delete('tab');
    else next.set('tab', value);
    const qs = next.toString();
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname);
  };

  const refresh = async () => {
    setRefreshing(true);
    try {
      const { bookings: fresh } = await api<{ bookings: BookingView[] }>(`/api/bookings?role=${perspective}`);
      setBookings(fresh);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not refresh. Please try again.');
    } finally {
      setRefreshing(false);
    }
  };

  const onAction = async (b: BookingView, action: BookingAction) => {
    const before = bookings;
    setBusyId(b.id);
    setBookings((list) => list.map((x) => (x.id === b.id ? { ...x, status: NEXT[action] } : x))); // optimistic
    try {
      const { booking } = await api<{ booking: Booking }>(`/api/bookings/${b.id}`, { method: 'PATCH', json: { action } });
      setBookings((list) => list.map((x) => (x.id === b.id ? { ...x, ...booking } : x)));
      toast.success(DONE_TOAST[action]);
      router.refresh(); // keep server-rendered counts (overview, tabs) in step
    } catch (err) {
      setBookings(before); // roll back
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Tabs tabs={tabs.map((t) => ({ value: t.value, label: t.label, count: groups[t.value].length }))} value={tab} onChange={setTab}>
      <div className="-mt-3 mb-4 flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={refresh}
          loading={refreshing}
          leftIcon={<RefreshCw className="h-4 w-4" />}
          aria-label="Refresh bookings"
        >
          Refresh
        </Button>
      </div>
      {tabs.map((t) => (
        <TabPanel key={t.value} value={t.value}>
          {perspective === 'student' && t.value === 'past' && history.lessons > 0 && (
            <section aria-label="Your lesson history" className="mb-5 rounded-2xl border border-line bg-surface-2 p-4">
              <h3 className="mb-3 text-sm font-semibold text-ink">Your lesson history</h3>
              <dl className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Lessons completed', value: history.lessons, Icon: GraduationCap },
                  { label: 'Hours learned', value: history.hours, Icon: Clock },
                  { label: history.tutors === 1 ? 'Tutor' : 'Tutors', value: history.tutors, Icon: Users },
                ].map(({ label, value, Icon }) => (
                  <div key={label}>
                    <dt className="flex flex-col items-center gap-1 text-xs text-muted">
                      <Icon className="h-4 w-4 text-primary" aria-hidden />
                      {label}
                    </dt>
                    <dd className="font-display text-2xl text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {groups[t.value].length === 0 ? (
            <EmptyState
              icon={t.empty.icon}
              title={t.empty.title}
              description={t.empty.description}
              action={
                perspective === 'student' ? (
                  <Button href="/tutors" leftIcon={<Search className="h-4 w-4" />}>
                    Find a tutor
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="space-y-4">
              <AnimatePresence initial={false}>
                {groups[t.value].map((b) => (
                  <motion.li
                    key={b.id}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, x: -16 }}
                    transition={{ duration: 0.2 }}
                  >
                    <BookingCard
                      booking={b}
                      perspective={perspective}
                      viewerTz={viewerTz}
                      busy={busyId === b.id}
                      conflict={perspective === 'tutor' && conflicts(b)}
                      onAction={onAction}
                      extraActions={extraActions(b)}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </TabPanel>
      ))}
      {reviewing && (
        <ReviewDialog
          open
          onOpenChange={(o) => !o && setReviewing(null)}
          bookingId={reviewing.id}
          tutorName={reviewing.tutor.full_name}
          subject={reviewing.subject_name}
          onReviewed={(rating) => {
            markReviewed(reviewing.id, rating);
            router.refresh();
          }}
        />
      )}
    </Tabs>
  );
}

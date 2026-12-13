'use client';

import * as React from 'react';
import Link from 'next/link';
import { formatInTimeZone } from 'date-fns-tz';
import { formatDistanceToNowStrict } from 'date-fns';
import { AlertTriangle, CalendarPlus, Check, CheckCheck, MapPin, Monitor, RotateCcw, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { VerifiedBadge } from '@/components/profile/VerifiedBadge';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { downloadIcs } from '@/components/dashboard/calendar';
import { cn } from '@/lib/utils';
import type { BookingView } from '@/lib/bookings';

export type BookingAction = 'accept' | 'decline' | 'cancel' | 'complete';

const STEPS = ['Requested', 'Accepted', 'Completed'] as const;
function Timeline({ status }: { status: BookingView['status'] }) {
  const reached = status === 'completed' ? 3 : status === 'accepted' ? 2 : 1;
  if (status === 'cancelled' || status === 'declined') return null;
  return (
    <ol className="flex flex-wrap items-center gap-1 text-[11px]" aria-label="Progress">
      {STEPS.map((s, i) => (
        <li key={s} className="flex items-center gap-1">
          <span
            className={cn(
              'rounded-full px-2 py-0.5',
              i < reached ? 'bg-primary/10 font-medium text-primary' : 'bg-surface-2 text-muted',
            )}
          >
            {i < reached && <Check className="mr-0.5 inline h-3 w-3" aria-hidden />}
            {s}
          </span>
          {i < STEPS.length - 1 && <span className="text-muted" aria-hidden>→</span>}
        </li>
      ))}
    </ol>
  );
}

/**
 * One booking (Feature 9), from the student's or the tutor's point of view.
 * Shows who, what, when (viewer's timezone + the tutor's), mode, status and the actions allowed now.
 */
export function BookingCard({
  booking: b,
  perspective,
  viewerTz,
  busy,
  conflict,
  onAction,
  extraActions,
}: {
  booking: BookingView;
  perspective: 'student' | 'tutor';
  viewerTz: string;
  busy: boolean;
  conflict?: boolean;
  onAction: (b: BookingView, action: BookingAction) => Promise<void>;
  extraActions?: React.ReactNode;
}) {
  const [confirm, setConfirm] = React.useState<BookingAction | null>(null);
  const other = perspective === 'student' ? b.tutor : b.student;
  const otherFirst = other.full_name.split(' ')[0];
  const now = Date.now();
  const started = Date.parse(b.starts_at) <= now;
  const ended = Date.parse(b.ends_at) <= now;
  const minutes = Math.round((Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60000);
  const expired = b.status === 'pending' && started;
  const shownTz = perspective === 'tutor' ? b.tutor.timezone : viewerTz;

  const canAcceptDecline = perspective === 'tutor' && b.status === 'pending' && !started;
  const canCancel = (b.status === 'pending' || b.status === 'accepted') && !started;
  const canComplete = b.status === 'accepted' && ended;
  const canCalendar = (b.status === 'accepted' || b.status === 'pending') && !ended;

  const dialog: Record<BookingAction, { title: string; description: string; label: string; tone: 'danger' | 'primary' }> = {
    accept: {
      title: `Accept ${otherFirst}'s request?`,
      description: `${b.subject_name}, ${formatInTimeZone(new Date(b.starts_at), shownTz, 'EEE d MMM, h:mm a')}. ${otherFirst} will be notified.`,
      label: 'Accept',
      tone: 'primary',
    },
    decline: {
      title: `Decline ${otherFirst}'s request?`,
      description: `${otherFirst} will be notified and can choose another time.`,
      label: 'Decline',
      tone: 'danger',
    },
    cancel: {
      title: 'Cancel this booking?',
      description: `Are you sure? ${otherFirst} will be notified.`,
      label: 'Cancel booking',
      tone: 'danger',
    },
    complete: {
      title: 'Mark this lesson as completed?',
      description: 'Do this once the lesson has taken place.',
      label: 'Mark completed',
      tone: 'primary',
    },
  };

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Avatar name={other.full_name} src={other.avatar_url} size="md" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {perspective === 'student' ? (
              <Link href={`/tutors/${b.tutor_id}`} className="font-display text-lg text-ink hover:text-primary">
                {other.full_name}
              </Link>
            ) : (
              <span className="font-display text-lg text-ink">{other.full_name}</span>
            )}
            {perspective === 'student' && <VerifiedBadge status={b.tutor.verification_status} size="sm" />}
            <span className="ml-auto">
              <StatusBadge status={b.status} expired={expired} />
            </span>
          </div>

          <p className="text-sm font-medium text-ink">
            {b.subject_name} · {minutes} min ·{' '}
            <span className="inline-flex items-center gap-1 text-muted">
              {b.mode === 'online' ? <Monitor className="h-3.5 w-3.5" aria-hidden /> : <MapPin className="h-3.5 w-3.5" aria-hidden />}
              {b.mode === 'online' ? 'Online' : 'In person'}
            </span>
          </p>

          <div className="text-sm">
            <p className="text-ink">
              {formatInTimeZone(new Date(b.starts_at), shownTz, 'EEEE d MMMM, h:mm a')}
              <span className="text-muted"> · {ended ? 'ended' : started ? 'in progress' : formatDistanceToNowStrict(new Date(b.starts_at), { addSuffix: true, roundingMethod: 'floor' })}</span>
            </p>
            {perspective === 'student' && viewerTz !== b.tutor.timezone && (
              <p className="text-xs text-muted">
                Tutor&apos;s time: {formatInTimeZone(new Date(b.starts_at), b.tutor.timezone, 'h:mm a zzz')}
              </p>
            )}
          </div>

          <Timeline status={b.status} />

          {perspective === 'student' && b.status === 'completed' && (
            <Badge tone={b.has_review ? 'accent' : 'neutral'}>
              {b.has_review ? `Reviewed${b.review_rating ? ` ★${b.review_rating}` : ''}` : 'Review pending'}
            </Badge>
          )}

          {conflict && (
            <Badge tone="warning" icon={<AlertTriangle className="h-3.5 w-3.5" aria-hidden />}>
              Conflicts with an accepted lesson
            </Badge>
          )}

          {b.note && (
            <details className="text-sm">
              <summary className="cursor-pointer text-primary">Note from {perspective === 'tutor' ? otherFirst : 'you'}</summary>
              <p className="mt-1 whitespace-pre-line rounded-lg bg-surface-2 p-3 text-ink">{b.note}</p>
            </details>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {canAcceptDecline && (
              <>
                <Button
                  size="sm"
                  onClick={() => setConfirm('accept')}
                  disabled={busy || conflict}
                  leftIcon={<Check className="h-4 w-4" />}
                  title={conflict ? 'Overlaps a lesson you already accepted' : undefined}
                >
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger"
                  onClick={() => setConfirm('decline')}
                  disabled={busy}
                  leftIcon={<X className="h-4 w-4" />}
                >
                  Decline
                </Button>
              </>
            )}
            {canComplete && (
              <Button size="sm" onClick={() => setConfirm('complete')} disabled={busy} leftIcon={<CheckCheck className="h-4 w-4" />}>
                Mark completed
              </Button>
            )}
            {extraActions}
            {canCalendar && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => downloadIcs(b, other.full_name)}
                leftIcon={<CalendarPlus className="h-4 w-4" />}
              >
                Add to calendar
              </Button>
            )}
            {perspective === 'student' && (
              <Button size="sm" variant="secondary" href={`/tutors/${b.tutor_id}#booking`} leftIcon={<RotateCcw className="h-4 w-4" />}>
                Rebook
              </Button>
            )}
            {canCancel && !canAcceptDecline && (
              <Button size="sm" variant="ghost" className="text-danger" onClick={() => setConfirm('cancel')} disabled={busy}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>

      {confirm && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title={dialog[confirm].title}
          description={dialog[confirm].description}
          confirmLabel={dialog[confirm].label}
          tone={dialog[confirm].tone}
          loading={busy}
          onConfirm={async () => {
            await onAction(b, confirm);
            setConfirm(null);
          }}
        />
      )}
    </Card>
  );
}

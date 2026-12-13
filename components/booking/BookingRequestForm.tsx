'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { formatInTimeZone } from 'date-fns-tz';
import { CalendarCheck, Check, Info, LogIn, MapPin, Monitor } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { FormField } from '@/components/ui/FormField';
import { Select, Textarea } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { DayStrip, addDays } from '@/components/booking/DayStrip';
import { TimeGrid } from '@/components/booking/TimeGrid';
import { loadSubjects } from '@/components/search/SearchBox';
import { api, ApiError } from '@/lib/fetcher';
import { DURATIONS, MAX_DAYS_AHEAD } from '@/lib/constants';
import { formatMoney } from '@/lib/format';
import { weekdayOf } from '@/lib/booking-rules';
import type { Booking, SessionMode, Subject, TutorDirectoryRow, UserRole } from '@/lib/types';

type Slot = { startsAt: string; endsAt: string };
type SlotsData = { slots: Slot[]; timezone: string; weekdays: number[] };

// Workaround for the kit Select losing bg-surface (see components/search/TutorSearch.tsx).
const KIT_SELECT_BG = '[background-color:rgb(var(--surface))]';

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">{n}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * The booking request flow (Feature 8): subject + mode → day → duration → time → note → summary → send.
 * Times are shown in the viewer's timezone; the tutor's own time is shown under the summary.
 * Everything is checked again by POST /api/bookings.
 */
export function BookingRequestForm({
  tutor,
  viewerRole,
  today,
}: {
  tutor: TutorDirectoryRow;
  viewerRole: UserRole | null;
  today: string; // tutor's calendar day "today", computed on the server
}) {
  const reduce = useReducedMotion();
  const firstName = tutor.full_name.split(' ')[0];
  const canRequest = viewerRole === 'student' || viewerRole === 'parent';
  const maxDate = addDays(today, MAX_DAYS_AHEAD);
  const modes: SessionMode[] = tutor.teaching_mode === 'both' ? ['online', 'in_person'] : [tutor.teaching_mode];

  const [viewerTz, setViewerTz] = React.useState(tutor.timezone);
  React.useEffect(() => setViewerTz(Intl.DateTimeFormat().resolvedOptions().timeZone || tutor.timezone), [tutor.timezone]);

  const [subjects, setSubjects] = React.useState<Subject[] | null>(null);
  const [subjectId, setSubjectId] = React.useState<number | null>(tutor.subject_ids.length === 1 ? tutor.subject_ids[0] : null);
  const [mode, setMode] = React.useState<SessionMode>(modes[0]);
  const [date, setDate] = React.useState(today);
  const [duration, setDuration] = React.useState<number>(60);
  const [startsAt, setStartsAt] = React.useState<string | null>(null);
  const [note, setNote] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState<Booking | null>(null);

  const [slotsData, setSlotsData] = React.useState<SlotsData | null>(null);
  const [slotsLoading, setSlotsLoading] = React.useState(true);
  const [slotsError, setSlotsError] = React.useState<string | null>(null);
  const [reload, setReload] = React.useState(0);
  const movedToFirstOpenDay = React.useRef(false);

  React.useEffect(() => {
    loadSubjects()
      .then((all) => setSubjects(all.filter((s) => tutor.subject_ids.includes(s.id))))
      .catch(() => setSubjects([]));
  }, [tutor.subject_ids]);

  // Free times for the chosen day and duration.
  React.useEffect(() => {
    const controller = new AbortController();
    setSlotsLoading(true);
    setSlotsError(null);
    api<SlotsData>(`/api/tutors/${tutor.tutor_id}/slots?date=${date}&duration=${duration}`, { signal: controller.signal })
      .then((d) => {
        setSlotsData(d);
        setStartsAt((cur) => (cur && d.slots.some((s) => s.startsAt === cur) ? cur : null));
        // On first load, jump to the first day the tutor actually teaches.
        if (!movedToFirstOpenDay.current) {
          movedToFirstOpenDay.current = true;
          if (d.slots.length === 0) {
            for (let i = 1; i <= 14; i++) {
              const next = addDays(today, i);
              if (d.weekdays.includes(weekdayOf(next))) {
                setDate(next);
                break;
              }
            }
          }
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setSlotsError(err instanceof ApiError ? err.message : 'Could not load times.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setSlotsLoading(false);
      });
    return () => controller.abort();
  }, [tutor.tutor_id, date, duration, today, reload]);

  const chosen = slotsData?.slots.find((s) => s.startsAt === startsAt) ?? null;
  const price = (tutor.hourly_fee * duration) / 60;
  const subjectName = subjects?.find((s) => s.id === subjectId)?.name;
  const ready = canRequest && subjectId !== null && chosen !== null && !sending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !chosen || subjectId === null) return;
    setSending(true); // also blocks a double click
    try {
      const { booking } = await api<{ booking: Booking }>('/api/bookings', {
        json: { tutorId: tutor.tutor_id, subjectId, startsAt: chosen.startsAt, durationMinutes: duration, mode, note: note || undefined },
      });
      setDone(booking);
      toast.success(`Request sent to ${firstName}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not send the request. Please try again.';
      toast.error(msg);
      if (err instanceof ApiError && err.code === 'conflict') {
        setStartsAt(null);
        setReload((n) => n + 1); // that time was just taken: show what is still free
      }
    } finally {
      setSending(false);
    }
  };

  // ---------- success ----------
  if (done) {
    return (
      <div className="space-y-5 text-center" aria-live="polite">
        <motion.div
          initial={reduce ? false : { scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/15 text-success"
        >
          <Check className="h-8 w-8" aria-hidden />
        </motion.div>
        <div>
          <h3 className="font-display text-xl text-ink">Request sent</h3>
          <p className="mt-1 text-sm text-muted">{firstName} will accept or decline it. We&apos;ll notify you.</p>
        </div>
        <dl className="rounded-xl bg-surface-2 p-4 text-left text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted">Subject</dt><dd className="text-ink">{subjectName}</dd></div>
          <div className="mt-1 flex justify-between gap-3"><dt className="text-muted">When</dt><dd className="text-right text-ink">{formatInTimeZone(new Date(done.starts_at), viewerTz, 'EEE d MMM, h:mm a')}</dd></div>
          <div className="mt-1 flex justify-between gap-3"><dt className="text-muted">Mode</dt><dd className="text-ink">{done.mode === 'online' ? 'Online' : 'In person'}</dd></div>
        </dl>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button href="/dashboard/bookings" className="flex-1">View my bookings</Button>
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => {
              setDone(null);
              setStartsAt(null);
              setNote('');
              setReload((n) => n + 1);
            }}
          >
            Book another time
          </Button>
        </div>
      </div>
    );
  }

  // ---------- form ----------
  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {viewerRole && !canRequest && (
        <p className="flex gap-2 rounded-xl bg-surface-2 p-3 text-sm text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Only students and parents can request lessons.
        </p>
      )}

      <fieldset disabled={!canRequest && viewerRole !== null} className="space-y-6">
        <Step n={1} title="Subject and mode">
          <FormField label="Subject" htmlFor="booking-subject">
            <Select
              id="booking-subject"
              className={KIT_SELECT_BG}
              value={subjectId ?? ''}
              onChange={(e) => setSubjectId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">{subjects === null ? 'Loading subjects…' : 'Choose a subject'}</option>
              {(subjects ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </FormField>
          {modes.length > 1 ? (
            <SegmentedControl
              className="w-full [&>button]:flex-1 [&>button]:justify-center"
              options={[
                { value: 'online', label: 'Online', icon: <Monitor className="h-4 w-4" aria-hidden /> },
                { value: 'in_person', label: 'In person', icon: <MapPin className="h-4 w-4" aria-hidden /> },
              ]}
              value={mode}
              onChange={(v) => setMode(v as SessionMode)}
            />
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted">
              {modes[0] === 'online' ? <Monitor className="h-4 w-4" aria-hidden /> : <MapPin className="h-4 w-4" aria-hidden />}
              {firstName} teaches {modes[0] === 'online' ? 'online only' : 'in person only'}
              {modes[0] === 'in_person' && tutor.service_area ? ` (${tutor.service_area})` : ''}.
            </p>
          )}
        </Step>

        <Step n={2} title="Day">
          <DayStrip
            today={today}
            maxDate={maxDate}
            value={date}
            weekdays={slotsData?.weekdays ?? null}
            onChange={(d) => {
              setDate(d);
              setStartsAt(null);
            }}
          />
        </Step>

        <Step n={3} title="Length">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Lesson length">
            {DURATIONS.map((m) => (
              <Chip key={m} role="radio" aria-checked={duration === m} selected={duration === m} onClick={() => setDuration(m)}>
                {m < 60 ? `${m} min` : `${m / 60} h`}
              </Chip>
            ))}
          </div>
        </Step>

        <Step n={4} title="Time">
          <TimeGrid
            slots={slotsData?.slots ?? null}
            loading={slotsLoading}
            error={slotsError}
            viewerTz={viewerTz}
            value={startsAt}
            onChange={setStartsAt}
            onRetry={() => setReload((n) => n + 1)}
          />
          <p className="text-xs text-muted">
            Times are in your time zone ({viewerTz}).
            {viewerTz !== tutor.timezone && ` ${firstName} is in ${tutor.timezone}.`}
          </p>
        </Step>

        <Step n={5} title="Note (optional)">
          <Textarea
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What would you like to work on?"
            aria-label="Note for the tutor"
            className="min-h-[88px]"
          />
          <p className="text-right text-xs text-muted">{note.length}/500</p>
        </Step>
      </fieldset>

      <div className="space-y-3 rounded-xl bg-surface-2 p-4 text-sm">
        <div className="flex items-center gap-2 font-medium text-ink">
          <CalendarCheck className="h-4 w-4 text-primary" aria-hidden />
          Summary
        </div>
        {chosen ? (
          <>
            <p className="text-ink">
              {subjectName ?? 'Choose a subject'} · {mode === 'online' ? 'Online' : 'In person'} · {duration} min
            </p>
            <p className="text-ink">{formatInTimeZone(new Date(chosen.startsAt), viewerTz, "EEEE d MMMM, h:mm a")}</p>
            {viewerTz !== tutor.timezone && (
              <p className="text-xs text-muted">
                Tutor&apos;s time: {formatInTimeZone(new Date(chosen.startsAt), tutor.timezone, 'h:mm a zzz')}
              </p>
            )}
            <p className="text-ink">
              Estimated price: <span className="font-semibold">{formatMoney(price, tutor.currency)}</span>
            </p>
          </>
        ) : (
          <p className="text-muted">Pick a subject, day and time to see your summary.</p>
        )}
      </div>

      {viewerRole === null ? (
        <Button href={`/login?next=${encodeURIComponent(`/tutors/${tutor.tutor_id}`)}`} size="lg" variant="accent" className="w-full" leftIcon={<LogIn className="h-4 w-4" />}>
          Log in to request
        </Button>
      ) : canRequest ? (
        <Button type="submit" size="lg" variant="accent" className="w-full" disabled={!ready} loading={sending}>
          Send request
        </Button>
      ) : null}
    </form>
  );
}

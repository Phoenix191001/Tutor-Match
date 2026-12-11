'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { api } from '@/lib/fetcher';
import { dayName } from '@/lib/format';
import type { AvailabilitySlot } from '@/lib/types';
import { cn } from '@/lib/utils';
import { MAX_RANGES_PER_DAY } from '@/lib/validation/availability';

type Range = { localId: string; start_time: string; end_time: string };
type DaySlots = Record<number, Range[]>;

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0]; // display order; stored 0 = Sunday
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND_DAYS = [0, 6];

function makeId(): string {
  return Math.random().toString(36).slice(2);
}

function timeOptions(): string[] {
  const out: string[] = [];
  for (let mins = 6 * 60; mins <= 23 * 60 + 30; mins += 30) {
    out.push(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
  }
  return out;
}
const TIME_OPTIONS = timeOptions();

function slotsToDaySlots(slots: AvailabilitySlot[]): DaySlots {
  const map: DaySlots = {};
  for (const day of ALL_DAYS) map[day] = [];
  for (const s of slots) {
    (map[s.day_of_week] ??= []).push({
      localId: makeId(),
      start_time: s.start_time.slice(0, 5),
      end_time: s.end_time.slice(0, 5),
    });
  }
  for (const day of ALL_DAYS) map[day].sort((a, b) => a.start_time.localeCompare(b.start_time));
  return map;
}

function daySlotsToPayload(daySlots: DaySlots) {
  const out: { day_of_week: number; start_time: string; end_time: string }[] = [];
  for (const day of ALL_DAYS) {
    for (const r of daySlots[day] ?? []) out.push({ day_of_week: day, start_time: r.start_time, end_time: r.end_time });
  }
  return out;
}

/** Strips client-only ids and sorts, so two DaySlots snapshots can be compared for dirtiness. */
function forCompare(daySlots: DaySlots) {
  const out: Record<number, { start_time: string; end_time: string }[]> = {};
  for (const day of ALL_DAYS) {
    out[day] = (daySlots[day] ?? [])
      .map(({ start_time, end_time }) => ({ start_time, end_time }))
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }
  return out;
}

function findDayError(ranges: Range[]): string | null {
  if (ranges.length > MAX_RANGES_PER_DAY) return `Use at most ${MAX_RANGES_PER_DAY} ranges a day.`;
  const sorted = [...ranges].sort((a, b) => a.start_time.localeCompare(b.start_time));
  for (const r of sorted) {
    if (r.end_time <= r.start_time) return 'End time must be after start time.';
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].end_time > sorted[i + 1].start_time) return 'These time ranges overlap.';
  }
  return null;
}

function DayRow({
  day,
  ranges,
  error,
  onToggle,
  onAddRange,
  onRemoveRange,
  onChangeRange,
}: {
  day: number;
  ranges: Range[];
  error: string | null;
  onToggle: (day: number) => void;
  onAddRange: (day: number) => void;
  onRemoveRange: (day: number, localId: string) => void;
  onChangeRange: (day: number, localId: string, field: 'start_time' | 'end_time', value: string) => void;
}) {
  const enabled = ranges.length > 0;
  return (
    <div className="py-4">
      <div className="flex flex-wrap items-center gap-3">
        <Switch checked={enabled} onCheckedChange={() => onToggle(day)} aria-label={`Toggle availability on ${dayName(day)}`} />
        <span className="w-24 shrink-0 font-medium text-ink">{dayName(day)}</span>
        {!enabled && <span className="text-sm text-muted">Not available</span>}
        {enabled && ranges.length < MAX_RANGES_PER_DAY && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto sm:ml-0"
            onClick={() => onAddRange(day)}
            leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden />}
          >
            Add range
          </Button>
        )}
      </div>
      {enabled && (
        <div className="mt-3 space-y-2 sm:pl-[108px]">
          {ranges.map((r, idx) => (
            <div key={r.localId} className="flex flex-wrap items-center gap-2">
              <Select
                value={r.start_time}
                onChange={(e) => onChangeRange(day, r.localId, 'start_time', e.target.value)}
                className="w-auto min-w-[7rem]"
                aria-label={`${dayName(day)} range ${idx + 1} start time`}
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <span className="text-sm text-muted">to</span>
              <Select
                value={r.end_time}
                onChange={(e) => onChangeRange(day, r.localId, 'end_time', e.target.value)}
                className="w-auto min-w-[7rem]"
                aria-label={`${dayName(day)} range ${idx + 1} end time`}
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <button
                type="button"
                onClick={() => onRemoveRange(day, r.localId)}
                aria-label={`Remove ${dayName(day)} range ${idx + 1}`}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-2 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Compact live preview: one horizontal track per day (6 AM – midnight), filled blocks per range. */
function WeekGrid({ daySlots }: { daySlots: DaySlots }) {
  const DAY_START = 6 * 60;
  const DAY_END = 24 * 60;
  const SPAN = DAY_END - DAY_START;

  function pct(time: string) {
    const [h, m] = time.split(':').map(Number);
    return ((h * 60 + m - DAY_START) / SPAN) * 100;
  }

  return (
    <div className="space-y-1.5">
      {MONDAY_FIRST.map((day) => {
        const ranges = daySlots[day] ?? [];
        return (
          <div key={day} className="flex items-center gap-2">
            <span className="w-9 shrink-0 text-xs font-medium text-muted">{dayName(day, true)}</span>
            <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-surface-2" aria-hidden>
              {ranges.map((r) => (
                <div
                  key={r.localId}
                  className="absolute inset-y-0 rounded-sm bg-primary/20"
                  style={{ left: `${pct(r.start_time)}%`, width: `${Math.max(pct(r.end_time) - pct(r.start_time), 1)}%` }}
                />
              ))}
            </div>
          </div>
        );
      })}
      <div className="flex items-center gap-2 text-[10px] text-muted">
        <span className="w-9 shrink-0" aria-hidden />
        <div className="flex flex-1 justify-between">
          <span>6 AM</span>
          <span>Noon</span>
          <span>6 PM</span>
          <span>Midnight</span>
        </div>
      </div>
    </div>
  );
}

/** /tutor/availability — weekly planner: toggle days, add time ranges, presets, live preview grid. */
export function WeeklyAvailabilityPlanner({
  initialSlots,
  timezone,
}: {
  initialSlots: AvailabilitySlot[];
  timezone: string;
}) {
  const router = useRouter();
  const initial = React.useMemo(() => slotsToDaySlots(initialSlots), [initialSlots]);
  const [daySlots, setDaySlots] = React.useState<DaySlots>(initial);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // When the server data changes underneath us (e.g. after our own save + router.refresh()),
  // resync the local draft so it reflects what was actually persisted.
  React.useEffect(() => {
    setDaySlots(initial);
  }, [initial]);

  const isDirty = React.useMemo(
    () => JSON.stringify(forCompare(daySlots)) !== JSON.stringify(forCompare(initial)),
    [daySlots, initial],
  );
  const dayErrors = React.useMemo(() => {
    const errs: Record<number, string | null> = {};
    for (const day of ALL_DAYS) errs[day] = findDayError(daySlots[day] ?? []);
    return errs;
  }, [daySlots]);
  const hasErrors = Object.values(dayErrors).some(Boolean);

  React.useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  function toggleDay(day: number) {
    setDaySlots((prev) => {
      const enabled = (prev[day] ?? []).length > 0;
      return { ...prev, [day]: enabled ? [] : [{ localId: makeId(), start_time: '09:00', end_time: '17:00' }] };
    });
  }
  function addRange(day: number) {
    setDaySlots((prev) => {
      const ranges = prev[day] ?? [];
      if (ranges.length >= MAX_RANGES_PER_DAY) return prev;
      return { ...prev, [day]: [...ranges, { localId: makeId(), start_time: '09:00', end_time: '17:00' }] };
    });
  }
  function removeRange(day: number, localId: string) {
    setDaySlots((prev) => ({ ...prev, [day]: (prev[day] ?? []).filter((r) => r.localId !== localId) }));
  }
  function changeRange(day: number, localId: string, field: 'start_time' | 'end_time', value: string) {
    setDaySlots((prev) => ({
      ...prev,
      [day]: (prev[day] ?? []).map((r) => (r.localId === localId ? { ...r, [field]: value } : r)),
    }));
  }
  function applyPreset(preset: 'weekday-evenings' | 'weekends' | 'clear') {
    setDaySlots((prev) => {
      if (preset === 'clear') {
        const next: DaySlots = {};
        for (const day of ALL_DAYS) next[day] = [];
        return next;
      }
      const next = { ...prev };
      if (preset === 'weekday-evenings') {
        for (const d of WEEKDAYS) next[d] = [{ localId: makeId(), start_time: '17:00', end_time: '21:00' }];
      } else {
        for (const d of WEEKEND_DAYS) next[d] = [{ localId: makeId(), start_time: '10:00', end_time: '18:00' }];
      }
      return next;
    });
  }
  function copyMondayToWeekdays() {
    const monday = daySlots[1] ?? [];
    if (monday.length === 0) {
      toast('Turn on Monday and add a time range first.');
      return;
    }
    setDaySlots((prev) => {
      const next = { ...prev };
      for (const d of [2, 3, 4, 5]) {
        next[d] = monday.map((r) => ({ ...r, localId: makeId() }));
      }
      return next;
    });
  }
  function discard() {
    setDaySlots(initial);
  }
  async function save() {
    if (hasErrors) {
      toast.error('Fix the highlighted days before saving.');
      return;
    }
    setIsSubmitting(true);
    try {
      await api('/api/availability', { method: 'PUT', json: { slots: daySlotsToPayload(daySlots) } });
      toast.success('Availability saved');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save availability.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 pb-28">
      <Card>
        <CardHeader>
          <h2 className="font-display text-xl text-ink">Weekly availability</h2>
          <p className="text-sm text-muted">
            Turn on the days you teach and add one or more time ranges per day (up to {MAX_RANGES_PER_DAY}). Times
            are in <span className="font-medium text-ink">{timezone.replace('_', ' ')}</span> — change this on the{' '}
            <Link href="/tutor/profile" className="text-primary underline-offset-2 hover:underline">
              Profile
            </Link>{' '}
            page.
          </p>
        </CardHeader>
        <CardBody className="divide-y divide-line">
          {MONDAY_FIRST.map((day) => (
            <DayRow
              key={day}
              day={day}
              ranges={daySlots[day] ?? []}
              error={dayErrors[day]}
              onToggle={toggleDay}
              onAddRange={addRange}
              onRemoveRange={removeRange}
              onChangeRange={changeRange}
            />
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="font-display text-lg text-ink">Quick actions</h3>
        </CardHeader>
        <CardBody className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={copyMondayToWeekdays}
            leftIcon={<Copy className="h-3.5 w-3.5" aria-hidden />}
          >
            Copy Monday to weekdays
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyPreset('weekday-evenings')}>
            Weekday evenings · 5–9 PM
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyPreset('weekends')}>
            Weekends · 10 AM–6 PM
          </Button>
          <Button variant="ghost" size="sm" onClick={() => applyPreset('clear')}>
            Clear all
          </Button>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="font-display text-lg text-ink">Preview</h3>
          <p className="text-sm text-muted">Updates live as you edit — this is roughly what students will see.</p>
        </CardHeader>
        <CardBody>
          <WeekGrid daySlots={daySlots} />
        </CardBody>
      </Card>

      <div
        className={cn(
          'fixed inset-x-0 bottom-16 z-30 border-t border-line bg-surface/95 backdrop-blur transition-transform duration-200 md:bottom-0',
          isDirty ? 'translate-y-0' : 'pointer-events-none translate-y-[200%]',
        )}
        aria-hidden={!isDirty}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="text-sm font-medium text-ink" role="status">
            Unsaved changes
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" disabled={isSubmitting} tabIndex={isDirty ? 0 : -1} onClick={discard}>
              Discard
            </Button>
            <Button loading={isSubmitting} disabled={hasErrors} tabIndex={isDirty ? 0 : -1} onClick={save}>
              Save availability
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

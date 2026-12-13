import { CalendarClock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { dayName } from '@/lib/format';
import type { AvailabilitySlot } from '@/lib/types';

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0]; // display order; stored 0 = Sunday

function formatTime(time: string): string {
  const [h, m] = time.slice(0, 5).split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Read-only weekly availability summary. Used on the public tutor profile.
 * Props: `{ slots, timezone }` — compact chip list, wraps naturally on mobile.
 */
export function WeeklyAvailability({ slots, timezone }: { slots: AvailabilitySlot[]; timezone: string }) {
  const ranges = MONDAY_FIRST.flatMap((day) =>
    slots
      .filter((s) => s.day_of_week === day)
      .sort((a, b) => a.start_time.localeCompare(b.start_time))
      .map((s) => ({ day, ...s })),
  );

  if (ranges.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-surface/60 px-5 py-6 text-sm text-muted">
        <CalendarClock className="h-5 w-5 text-primary" aria-hidden />
        No availability yet — students can’t book you.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {ranges.map((r) => (
          <Badge key={r.id} tone="primary" icon={<CalendarClock className="h-3.5 w-3.5" aria-hidden />}>
            {dayName(r.day, true)} · {formatTime(r.start_time)} – {formatTime(r.end_time)}
          </Badge>
        ))}
      </div>
      <p className="text-xs text-muted">Times shown in {timezone.replace('_', ' ')}.</p>
    </div>
  );
}

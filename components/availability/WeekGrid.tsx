import { dayName } from '@/lib/format';

export type Range = { localId: string; start_time: string; end_time: string };
export type DaySlots = Record<number, Range[]>;

export const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0]; // display order; stored 0 = Sunday

/** Compact live preview: one horizontal track per day (6 AM – midnight), filled blocks per range. */
export function WeekGrid({ daySlots }: { daySlots: DaySlots }) {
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

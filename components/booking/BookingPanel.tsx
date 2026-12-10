import type { TutorDirectoryRow } from '@/lib/types';

/** PLACEHOLDER (owner: Mohsin). Replaced by the real booking flow in Task M4. Keep the default export + props. */
export default function BookingPanel({ tutor }: { tutor: TutorDirectoryRow }) {
  return (
    <div id="booking" className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <h2 className="font-display text-xl text-ink">Request a lesson</h2>
      <p className="mt-1 text-sm text-muted">Booking for {tutor.full_name} opens soon.</p>
    </div>
  );
}

import { formatInTimeZone } from 'date-fns-tz';
import { BookingRequestForm } from '@/components/booking/BookingRequestForm';
import { getCurrentUser } from '@/lib/auth';
import { formatMoney } from '@/lib/format';
import type { TutorDirectoryRow } from '@/lib/types';

/**
 * "Request a lesson" card on the tutor's public profile (Feature 8).
 * Server part: reads who is signed in (so the form can show "Log in to request" or the
 * students-only notice) and the tutor's "today"; the interactive form is a client component.
 * Default export + props `{ tutor }` are the shared contract (Saad's profile page renders it).
 */
export default async function BookingPanel({ tutor }: { tutor: TutorDirectoryRow }) {
  const current = await getCurrentUser();
  const today = formatInTimeZone(new Date(), tutor.timezone, 'yyyy-MM-dd');
  const firstName = tutor.full_name.split(' ')[0];

  return (
    <div id="booking" className="scroll-mt-24 rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
      <div className="mb-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-xl text-ink">Request a lesson</h2>
          <p className="text-sm text-ink">
            <span className="font-semibold">{formatMoney(tutor.hourly_fee, tutor.currency)}</span>
            <span className="text-muted"> / hour</span>
          </p>
        </div>
        <p className="mt-1 text-sm text-muted">Free to request. {firstName} will confirm.</p>
      </div>
      <BookingRequestForm tutor={tutor} viewerRole={current?.profile.role ?? null} today={today} />
    </div>
  );
}

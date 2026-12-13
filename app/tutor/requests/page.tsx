import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { BookingsBoard } from '@/components/dashboard/BookingsBoard';
import { requirePageRole } from '@/lib/auth';
import { listBookings } from '@/lib/bookings';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Lesson requests' };

/** /tutor/requests — the tutor accepts or declines requests and manages lessons (Feature 9). */
export default async function TutorRequestsPage() {
  const { user } = await requirePageRole(['tutor'], '/tutor/requests');
  const result = await listBookings(createClient(), user.id, { role: 'tutor' });

  return (
    <div>
      <PageHeader
        eyebrow="Tutor"
        title="Lesson requests"
        description="Accept or decline new requests, and keep track of your lessons. Times are shown in your own timezone."
      />
      {result.error ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl border border-danger/30 bg-danger/5 p-5 text-sm text-ink">
          <AlertTriangle className="h-5 w-5 text-danger" aria-hidden />
          We couldn&apos;t load your requests. Please refresh the page.
        </p>
      ) : (
        <BookingsBoard initial={result.bookings ?? []} perspective="tutor" />
      )}
    </div>
  );
}

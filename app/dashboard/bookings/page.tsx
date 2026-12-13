import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { BookingsBoard } from '@/components/dashboard/BookingsBoard';
import { requirePageRole } from '@/lib/auth';
import { listBookings } from '@/lib/bookings';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My bookings' };

/** /dashboard/bookings — the student's lessons in four tabs (Feature 9). */
export default async function MyBookingsPage() {
  const { user } = await requirePageRole(['student', 'parent'], '/dashboard/bookings');
  const result = await listBookings(createClient(), user.id, { role: 'student' });

  return (
    <div>
      <PageHeader title="My bookings" description="Track your requests and lessons, cancel if plans change, and add lessons to your calendar." />
      {result.error ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl border border-danger/30 bg-danger/5 p-5 text-sm text-ink">
          <AlertTriangle className="h-5 w-5 text-danger" aria-hidden />
          We couldn&apos;t load your bookings. Please refresh the page.
        </p>
      ) : (
        <BookingsBoard initial={result.bookings ?? []} perspective="student" />
      )}
    </div>
  );
}

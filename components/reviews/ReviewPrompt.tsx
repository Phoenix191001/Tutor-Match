'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Star } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ReviewDialog } from '@/components/reviews/ReviewDialog';
import type { BookingView } from '@/lib/bookings';

/** Dashboard nudge for the most recent completed, unreviewed lesson (Feature 10). */
export function ReviewPrompt({ booking }: { booking: BookingView }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const reviewed = React.useRef(false);
  if (hidden) return null;
  const first = booking.tutor.full_name.split(' ')[0];
  return (
    <Card className="flex flex-col gap-4 border-accent/40 bg-accent/5 p-5 sm:flex-row sm:items-center">
      <Avatar name={booking.tutor.full_name} src={booking.tutor.avatar_url} size="md" />
      <div className="flex-1">
        <p className="font-display text-lg text-ink">How was your lesson with {first}?</p>
        <p className="text-sm text-muted">{booking.subject_name} · a quick rating helps other students.</p>
      </div>
      <Button variant="accent" onClick={() => setOpen(true)} leftIcon={<Star className="h-4 w-4" />}>
        Leave a review
      </Button>
      <ReviewDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          // Hide the prompt only after the user has seen the thank-you screen and closed the dialog.
          if (!o && reviewed.current) {
            setHidden(true);
            router.refresh();
          }
        }}
        bookingId={booking.id}
        tutorName={booking.tutor.full_name}
        subject={booking.subject_name}
        onReviewed={() => {
          reviewed.current = true;
        }}
      />
    </Card>
  );
}

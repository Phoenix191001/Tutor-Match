import { Ban, CheckCircle2, Clock, GraduationCap, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { BookingStatus } from '@/lib/types';

const COPY: Record<BookingStatus, { label: string; tone: 'warning' | 'success' | 'danger' | 'neutral' | 'primary'; Icon: typeof Clock }> = {
  pending: { label: 'Pending', tone: 'warning', Icon: Clock },
  accepted: { label: 'Accepted', tone: 'success', Icon: CheckCircle2 },
  declined: { label: 'Declined', tone: 'danger', Icon: XCircle },
  cancelled: { label: 'Cancelled', tone: 'neutral', Icon: Ban },
  completed: { label: 'Completed', tone: 'primary', Icon: GraduationCap },
};

/** Booking status with colour AND icon + text (colour is never the only signal). */
export function StatusBadge({ status, expired }: { status: BookingStatus; expired?: boolean }) {
  if (expired) {
    return (
      <Badge tone="neutral" icon={<Clock className="h-3.5 w-3.5" aria-hidden />}>
        Expired
      </Badge>
    );
  }
  const { label, tone, Icon } = COPY[status];
  return (
    <Badge tone={tone} icon={<Icon className="h-3.5 w-3.5" aria-hidden />}>
      {label}
    </Badge>
  );
}

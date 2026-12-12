import { Bell, CalendarCheck, CalendarPlus, CalendarX2, FileCheck2, FileWarning, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Icon by notification type (types come from the database triggers). */
export function NotificationIcon({ type, className }: { type: string; className?: string }) {
  const map: Record<string, typeof Bell> = {
    booking_requested: CalendarPlus,
    booking_accepted: CalendarCheck,
    booking_declined: CalendarX2,
    booking_cancelled: CalendarX2,
    review_received: Star,
    verification_verified: FileCheck2,
    verification_rejected: FileWarning,
  };
  const Icon = map[type] ?? Bell;
  return <Icon className={cn('h-4 w-4', className)} aria-hidden />;
}

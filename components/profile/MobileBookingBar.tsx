'use client';

import { Button } from '@/components/ui/Button';

/**
 * Mobile only: sticky "Request lesson" bar above the tab bar that scrolls to the booking panel
 * (Mohsin's BookingPanel renders with id="booking").
 */
export function MobileBookingBar({ feeLabel }: { feeLabel: string }) {
  return (
    <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur md:bottom-0 lg:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <p className="text-sm text-muted">
          from <span className="font-medium text-ink">{feeLabel}</span> / hour
        </p>
        <Button
          variant="accent"
          onClick={() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        >
          Request lesson
        </Button>
      </div>
    </div>
  );
}

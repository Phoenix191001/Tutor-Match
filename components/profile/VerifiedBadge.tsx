'use client';

import { Clock, Shield, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Tooltip } from '@/components/ui/Tooltip';
import { VERIFICATION_COPY, VERIFICATION_TOOLTIP } from '@/lib/constants';
import type { VerificationStatus } from '@/lib/types';

export function VerifiedBadge({
  status,
  size = 'md',
  showLabel = true,
}: {
  status: VerificationStatus;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}) {
  const copy = VERIFICATION_COPY[status];
  const cls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const icon =
    status === 'verified' ? (
      <ShieldCheck className={cls} aria-hidden />
    ) : status === 'pending' ? (
      <Clock className={cls} aria-hidden />
    ) : (
      <Shield className={cls} aria-hidden />
    );
  return (
    <Tooltip content={VERIFICATION_TOOLTIP}>
      <span tabIndex={0} className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
        <Badge tone={copy.tone} icon={icon} className={size === 'sm' ? 'px-2 py-0.5 text-[11px]' : undefined}>
          {showLabel ? copy.label : <span className="sr-only">{copy.label}</span>}
        </Badge>
      </span>
    </Tooltip>
  );
}

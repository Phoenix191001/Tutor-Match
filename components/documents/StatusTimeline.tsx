import { Check, Clock, FileSearch } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VerificationStatus } from '@/lib/types';

const STEPS = [
  { key: 'not_submitted', label: 'Not submitted', icon: FileSearch },
  { key: 'in_review', label: 'In review', icon: Clock },
  { key: 'reviewed', label: 'Reviewed', icon: Check },
] as const;

/** Maps the DB status to a step index: unsubmitted/rejected both sit before "In review" once fixed. */
function stepIndex(status: VerificationStatus): number {
  if (status === 'pending') return 1;
  if (status === 'verified' || status === 'rejected') return 2;
  return 0;
}

export function StatusTimeline({ status }: { status: VerificationStatus }) {
  const active = stepIndex(status);
  return (
    <ol className="flex items-center gap-2" aria-label="Verification status">
      {STEPS.map((step, i) => {
        const done = i < active || (i === active && status !== 'unsubmitted');
        const current = i === active;
        const Icon = step.icon;
        return (
          <li key={step.key} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs',
                done ? 'border-primary bg-primary text-primary-ink' : 'border-line bg-surface text-muted',
                current && !done && 'border-primary text-primary',
              )}
              aria-current={current ? 'step' : undefined}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <span className={cn('text-sm', done || current ? 'text-ink' : 'text-muted')}>{step.label}</span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-line" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

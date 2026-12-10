'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Chip({
  selected,
  removable,
  onRemove,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  removable?: boolean;
  onRemove?: () => void;
}) {
  return (
    <span className="inline-flex">
      <button
        type="button"
        aria-pressed={selected}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
          selected
            ? 'border-primary bg-primary/10 font-medium text-primary'
            : 'border-line bg-surface text-ink hover:bg-surface-2',
          removable && 'rounded-r-none pr-2',
          className,
        )}
        {...props}
      >
        {children}
      </button>
      {removable && (
        <button
          type="button"
          aria-label="Remove"
          onClick={onRemove}
          className="inline-flex h-9 items-center rounded-r-full border border-l-0 border-primary bg-primary/10 pl-1 pr-2.5 text-primary hover:bg-primary/20"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </span>
  );
}

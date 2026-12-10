'use client';

import * as React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function StarRating({
  value,
  onChange,
  size = 18,
  showValue,
  className,
}: {
  value: number;
  onChange?: (n: number) => void;
  size?: number;
  showValue?: boolean;
  className?: string;
}) {
  const [hover, setHover] = React.useState(0);
  const shown = hover || value;
  const interactive = !!onChange;
  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      <span
        role={interactive ? 'radiogroup' : 'img'}
        aria-label={interactive ? 'Rating' : `Rated ${value.toFixed(1)} out of 5`}
        className="inline-flex"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = n <= Math.round(shown);
          const star = (
            <Star
              width={size}
              height={size}
              className={cn(filled ? 'fill-accent text-accent' : 'text-line', 'transition-colors')}
            />
          );
          return interactive ? (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onBlur={() => setHover(0)}
              onClick={() => onChange(n)}
              className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              {star}
            </button>
          ) : (
            <span key={n}>{star}</span>
          );
        })}
      </span>
      {showValue && <span className="text-sm font-medium text-ink">{value.toFixed(1)}</span>}
    </span>
  );
}

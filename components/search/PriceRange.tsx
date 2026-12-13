'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

/** Slider bounds. A min of 0 or a max of FEE_MAX means "no limit" on that side. */
export const FEE_MIN = 0;
export const FEE_MAX = 10000;
const STEP = 100;

const fmt = (n: number) => `Rs ${n.toLocaleString('en')}`;

export function priceLabel(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `${fmt(min)} – ${fmt(max)}`;
  if (min !== null) return `${fmt(min)}+`;
  if (max !== null) return `Up to ${fmt(max)}`;
  return 'Any price';
}

// Both native range inputs sit on one track; only their thumbs take pointer events.
const thumb =
  'pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent focus:outline-none [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent ' +
  '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-surface [&::-webkit-slider-thumb]:shadow-soft ' +
  '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-surface ' +
  'focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-primary/30';

/**
 * Accessible two-handle price slider: two layered native `<input type="range">`s
 * (so arrow keys, Page Up/Down and screen readers work for free) plus two number boxes.
 * Reports `null` for an open end. Calls `onChange` as the user moves (the parent decides when to apply).
 */
export function PriceRange({
  min,
  max,
  onChange,
}: {
  min: number | null;
  max: number | null;
  onChange: (min: number | null, max: number | null) => void;
}) {
  const lo = min ?? FEE_MIN;
  const hi = max ?? FEE_MAX;
  const id = React.useId();

  const emit = (nextLo: number, nextHi: number) =>
    onChange(nextLo <= FEE_MIN ? null : nextLo, nextHi >= FEE_MAX ? null : nextHi);

  const left = ((lo - FEE_MIN) / (FEE_MAX - FEE_MIN)) * 100;
  const right = 100 - ((hi - FEE_MIN) / (FEE_MAX - FEE_MIN)) * 100;

  const fromNumberBox = (raw: string, side: 'lo' | 'hi') => {
    const n = raw === '' ? (side === 'lo' ? FEE_MIN : FEE_MAX) : Math.max(FEE_MIN, Math.min(FEE_MAX, Number(raw)));
    if (Number.isNaN(n)) return;
    if (side === 'lo') emit(Math.min(n, hi), hi);
    else emit(lo, Math.max(n, lo));
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-ink" aria-live="polite">
        {priceLabel(min, max)}
        <span className="font-normal text-muted"> / hour</span>
      </p>

      <div className="relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" aria-hidden />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-primary"
          style={{ left: `${left}%`, right: `${right}%` }}
          aria-hidden
        />
        <input
          type="range"
          min={FEE_MIN}
          max={FEE_MAX}
          step={STEP}
          value={lo}
          aria-label="Minimum hourly fee"
          aria-valuetext={lo <= FEE_MIN ? 'No minimum' : fmt(lo)}
          onChange={(e) => emit(Math.min(Number(e.target.value), hi - STEP), hi)}
          className={cn(thumb, lo > FEE_MAX - 10 * STEP && 'z-10')}
        />
        <input
          type="range"
          min={FEE_MIN}
          max={FEE_MAX}
          step={STEP}
          value={hi}
          aria-label="Maximum hourly fee"
          aria-valuetext={hi >= FEE_MAX ? 'No maximum' : fmt(hi)}
          onChange={(e) => emit(lo, Math.max(Number(e.target.value), lo + STEP))}
          className={thumb}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label htmlFor={`${id}-min`} className="block text-xs text-muted">
          Min
          <input
            id={`${id}-min`}
            aria-label="Minimum hourly fee, number"
            type="number"
            inputMode="numeric"
            min={FEE_MIN}
            max={FEE_MAX}
            step={STEP}
            placeholder="0"
            value={min ?? ''}
            onChange={(e) => fromNumberBox(e.target.value, 'lo')}
            className="mt-1 h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </label>
        <label htmlFor={`${id}-max`} className="block text-xs text-muted">
          Max
          <input
            id={`${id}-max`}
            aria-label="Maximum hourly fee, number"
            type="number"
            inputMode="numeric"
            min={FEE_MIN}
            max={FEE_MAX}
            step={STEP}
            placeholder="Any"
            value={max ?? ''}
            onChange={(e) => fromNumberBox(e.target.value, 'hi')}
            className="mt-1 h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </label>
      </div>
      <p className="text-xs text-muted">Prices are shown in each tutor&apos;s own currency.</p>
    </div>
  );
}

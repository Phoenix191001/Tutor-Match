'use client';

import * as React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { initials } from '@/lib/format';

const SIZES = { xs: 24, sm: 32, md: 44, lg: 64, xl: 96 } as const;
const TEXT = { xs: 'text-[10px]', sm: 'text-xs', md: 'text-sm', lg: 'text-xl', xl: 'text-3xl' } as const;
const COLORS = [
  'bg-teal-100 text-teal-800',
  'bg-orange-100 text-orange-800',
  'bg-sky-100 text-sky-800',
  'bg-rose-100 text-rose-800',
  'bg-violet-100 text-violet-800',
  'bg-emerald-100 text-emerald-800',
  'bg-amber-100 text-amber-800',
];

function colorFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function Avatar({
  src,
  name,
  size = 'md',
  className,
}: {
  src?: string | null;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);
  const px = SIZES[size];
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold', !src || failed ? colorFor(name) : 'bg-surface-2', TEXT[size], className)}
      style={{ width: px, height: px }}
    >
      {src && !failed ? (
        <Image src={src} alt={name} width={px} height={px} className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
      {(!src || failed) && <span className="sr-only">{name}</span>}
    </span>
  );
}

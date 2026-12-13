'use client';

import * as React from 'react';
import { Check, GraduationCap, Presentation, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SignupRole } from '@/lib/validation/auth';

const ROLES: { value: SignupRole; title: string; text: string; icon: React.ElementType }[] = [
  { value: 'student', title: 'Student', text: 'Find a tutor for myself', icon: GraduationCap },
  { value: 'parent', title: 'Parent', text: 'Find a tutor for my child', icon: Users },
  { value: 'tutor', title: 'Tutor', text: 'Teach and earn', icon: Presentation },
];

/** Step 1 of registration: three large, keyboard-operable role cards (a radio group). */
export function RoleCards({
  value,
  onChange,
}: {
  value: SignupRole | undefined;
  onChange: (role: SignupRole) => void;
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const delta = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (index + delta + ROLES.length) % ROLES.length;
    onChange(ROLES[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label="Account type" className="grid gap-3">
      {ROLES.map((r, i) => {
        const selected = value === r.value;
        const Icon = r.icon;
        return (
          <button
            key={r.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (!value && i === 0) ? 0 : -1}
            onClick={() => onChange(r.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'group relative flex min-h-[76px] items-center gap-4 rounded-2xl border bg-surface p-4 text-left transition-all duration-150',
              'hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
              selected ? 'border-primary shadow-soft ring-2 ring-primary' : 'border-line',
            )}
          >
            <span
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors',
                selected ? 'bg-primary text-primary-ink' : 'bg-surface-2 text-primary',
              )}
            >
              <Icon className="h-6 w-6" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block font-display text-lg text-ink">{r.title}</span>
              <span className="block text-sm text-muted">{r.text}</span>
            </span>
            <span
              aria-hidden
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full border transition-all',
                selected ? 'scale-100 border-primary bg-primary text-primary-ink' : 'scale-90 border-line text-transparent',
              )}
            >
              <Check className="h-4 w-4" />
            </span>
          </button>
        );
      })}
    </div>
  );
}

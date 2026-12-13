'use client';

import * as React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import { passwordStrength } from '@/lib/validation/auth';

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
  /** Show the live strength meter under the field (register / new password). */
  showStrength?: boolean;
};

const BAR = ['bg-line', 'bg-danger', 'bg-warning', 'bg-primary', 'bg-success'] as const;
const TEXT = ['text-muted', 'text-danger', 'text-warning', 'text-primary', 'text-success'] as const;

/** Password field with a show/hide toggle and an optional live strength meter. */
export const PasswordInput = React.forwardRef<HTMLInputElement, Props>(function PasswordInput(
  { showStrength, className, onChange, ...props },
  ref,
) {
  const [visible, setVisible] = React.useState(false);
  const [value, setValue] = React.useState('');
  const strength = passwordStrength(value);
  const meterId = props.id ? `${props.id}-strength` : undefined;

  return (
    <div className="space-y-2">
      <div className="relative">
        <Input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={cn('pr-12', className)}
          aria-describedby={[props['aria-describedby'], showStrength && meterId].filter(Boolean).join(' ') || undefined}
          onChange={(e) => {
            setValue(e.target.value);
            onChange?.(e);
          }}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          {visible ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
        </button>
      </div>
      {showStrength && (
        <div id={meterId} aria-live="polite" className="space-y-1">
          <div className="flex gap-1" aria-hidden>
            {[1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors duration-200',
                  strength.score >= i ? BAR[strength.score] : 'bg-line',
                )}
              />
            ))}
          </div>
          <p className={cn('text-xs', TEXT[strength.score])}>
            {strength.label
              ? `Strength: ${strength.label}`
              : 'At least 8 characters. Mix upper and lower case, numbers and symbols for a stronger password.'}
          </p>
        </div>
      )}
    </div>
  );
});

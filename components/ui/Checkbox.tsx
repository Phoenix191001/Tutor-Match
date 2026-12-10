import * as React from 'react';
import { cn } from '@/lib/utils';

export const Checkbox = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { label?: React.ReactNode }
>(function Checkbox({ className, label, id, ...props }, ref) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-ink">
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className={cn('mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-md border-line accent-primary', className)}
        {...props}
      />
      {label && <span>{label}</span>}
    </label>
  );
});

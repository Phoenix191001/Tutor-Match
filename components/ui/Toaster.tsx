'use client';

import { Toaster as Sonner } from 'sonner';
import { useTheme } from 'next-themes';

export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={(resolvedTheme as 'light' | 'dark') ?? 'light'}
      position="top-center"
      toastOptions={{
        classNames: {
          toast: '!rounded-2xl !border !border-line !bg-surface !text-ink !shadow-lift',
          description: '!text-muted',
        },
      }}
    />
  );
}

'use client';

import { ThemeProvider } from 'next-themes';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { Toaster } from '@/components/ui/Toaster';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipPrimitive.Provider>
        {children}
        <Toaster />
      </TooltipPrimitive.Provider>
    </ThemeProvider>
  );
}

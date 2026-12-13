'use client';

import * as React from 'react';

/** Long text clamped to a few lines with a "Read more" toggle (only shown when it is long). */
export function ReadMore({ text, limit = 420 }: { text: string; limit?: number }) {
  const [open, setOpen] = React.useState(false);
  const long = text.length > limit;
  const shown = !long || open ? text : `${text.slice(0, limit).trimEnd()}…`;
  return (
    <div>
      <p className="whitespace-pre-line leading-relaxed text-ink/90">{shown}</p>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="mt-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          {open ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

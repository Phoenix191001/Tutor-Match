'use client';

import * as React from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import type { SubjectGroup } from '@/lib/subjectCatalog';

/** Searchable, grouped list of every subject. Links go to the tutor search filtered by subject. */
export function SubjectDirectory({ groups, ids }: { groups: SubjectGroup[]; ids: Record<string, number> }) {
  const [q, setQ] = React.useState('');
  const needle = q.trim().toLowerCase();
  const filtered = groups
    .map((g) => ({ ...g, subjects: g.subjects.filter((s) => s.toLowerCase().includes(needle)) }))
    .filter((g) => g.subjects.length > 0);

  const href = (name: string) =>
    ids[name] ? `/tutors?subjectId=${ids[name]}` : `/tutors?q=${encodeURIComponent(name)}`;

  return (
    <div className="space-y-8">
      <div className="sticky top-[4.5rem] z-20 -mx-4 space-y-3 bg-bg/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <label className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 shadow-soft focus-within:border-primary">
          <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">Search subjects</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search subjects, e.g. Physics, MDCAT, Calculus"
            className="h-12 w-full bg-transparent text-ink placeholder:text-muted/70 focus:outline-none"
          />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="text-muted hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        {!needle && (
          <nav aria-label="Jump to level" className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
            {groups.map((g) => (
              <a
                key={g.id}
                href={`#${g.id}`}
                className="shrink-0 rounded-full border border-primary/20 bg-surface px-3 py-1.5 text-sm text-primary transition-colors hover:bg-primary/5"
              >
                {g.title}
              </a>
            ))}
          </nav>
        )}
      </div>

      {filtered.length === 0 && (
        <p className="rounded-2xl border border-dashed border-line p-8 text-center text-muted">
          No subject matches “{q}”.{' '}
          <Link href={`/tutors?q=${encodeURIComponent(q)}`} className="font-medium text-primary hover:underline">
            Search tutors for it instead
          </Link>
        </p>
      )}

      {filtered.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="scroll-mt-48">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 id={`${g.id}-title`} className="font-display text-2xl text-ink sm:text-3xl">
                {g.title}
              </h2>
              <p className="text-sm text-muted">{g.blurb}</p>
            </div>
            <span className="text-xs text-muted">{g.subjects.length} subjects</span>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {g.subjects.map((s) => (
              <li key={s}>
                <Link
                  href={href(s)}
                  className="flex min-h-[48px] items-center rounded-xl border border-line bg-surface px-4 py-2 text-sm text-ink transition-colors hover:border-primary hover:text-primary"
                >
                  {s}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

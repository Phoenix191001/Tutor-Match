'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const POPULAR = ['Mathematics', 'English', 'Physics', 'Computer Science', 'IELTS Preparation'];

/** Homepage search: subject or name + city → /tutors?q=&city= (M7). */
export function HeroSearch() {
  const [q, setQ] = React.useState('');
  const [city, setCity] = React.useState('');

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (city.trim()) p.set('city', city.trim());
    // Results open in a new tab so the homepage stays open.
    window.open(`/tutors${p.toString() ? `?${p}` : ''}`, '_blank', 'noopener');
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={go}
        role="search"
        className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2 shadow-soft sm:flex-row sm:items-center"
      >
        <label className="flex flex-1 items-center gap-3 px-3">
          <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">Subject or tutor name</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Subject or tutor"
            className="h-12 w-full bg-transparent text-ink placeholder:text-muted/70 focus:outline-none"
          />
        </label>
        <span className="hidden h-8 w-px bg-line sm:block" aria-hidden />
        <label className="flex items-center gap-3 px-3 sm:w-40">
          <MapPin className="h-5 w-5 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">City</span>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            autoComplete="address-level2"
            className="h-12 w-full bg-transparent text-ink placeholder:text-muted/70 focus:outline-none"
          />
        </label>
        <Button
          type="submit"
          size="lg"
          variant="primary"
          className="sm:px-6"
          rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}
        >
          Find tutors
        </Button>
      </form>
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm lg:justify-start">
        <span className="text-muted">Popular:</span>
        {POPULAR.map((s) => (
          <Link
            key={s}
            href={`/tutors?q=${encodeURIComponent(s)}`}
            target="_blank"
            rel="noopener"
            className="rounded-full border border-primary/20 bg-surface px-3 py-1.5 text-primary transition-colors hover:border-primary hover:bg-primary/5"
          >
            {s}
          </Link>
        ))}
      </div>
    </div>
  );
}

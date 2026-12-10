'use client';

import * as React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, ChevronDown, MapPin, SearchX, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { SearchBox, loadSubjects } from '@/components/search/SearchBox';
import { TutorCard } from '@/components/search/TutorCard';
import { TutorGridSkeleton } from '@/components/search/TutorCardSkeleton';
import { api, ApiError } from '@/lib/fetcher';
import { COUNTRIES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { Subject, TutorSearchResult } from '@/lib/types';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Best match' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'fee_asc', label: 'Price: low → high' },
  { value: 'fee_desc', label: 'Price: high → low' },
  { value: 'newest', label: 'Newest' },
];
// Workaround for a kit bug: the kit Select's tailwind-merge call drops its `bg-surface`
// (it is treated as conflicting with `bg-[right_1rem_center]`), so native selects look grey.
// An arbitrary property does not conflict. Remove once the kit fix lands.
const KIT_SELECT_BG = '[background-color:rgb(var(--surface))]';
// Any of these in the URL means "the user searched", so an empty result offers "Clear filters"
// instead of the "no published tutors yet" message.
const FILTER_KEYS = ['q', 'subjectId', 'country', 'city', 'verifiedOnly', 'page', 'pageSize', 'sort'];

/** Updates a text value right away but reports it only after the user pauses typing. */
function useDebouncedCallback(fn: (v: string) => void, delay = 300) {
  const ref = React.useRef(fn);
  ref.current = fn;
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  React.useEffect(() => () => clearTimeout(timer.current), []);
  return React.useCallback(
    (v: string) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => ref.current(v), delay);
    },
    [delay],
  );
}

/**
 * Tutor discovery (Feature 5). The URL query string is the single source of truth:
 * every control writes to it, and the results are (re)loaded from GET /api/tutors whenever it changes.
 * The first page arrives server-rendered (`initial`) so it is fast and indexable.
 */
export function TutorSearch({
  initial,
  initialError,
  initialKey,
}: {
  initial: TutorSearchResult | null;
  initialError: string | null;
  initialKey: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = searchParams.toString();

  const q = searchParams.get('q') ?? '';
  const city = searchParams.get('city') ?? '';
  const country = searchParams.get('country') ?? '';
  const sort = searchParams.get('sort') ?? 'relevance';
  const verifiedOnly = searchParams.get('verifiedOnly') === 'true';
  const subjectId = Number(searchParams.get('subjectId')) || null;

  const [result, setResult] = React.useState<TutorSearchResult | null>(initial);
  const [error, setError] = React.useState<string | null>(initialError);
  const [loading, setLoading] = React.useState(false);
  const [retry, setRetry] = React.useState(0);
  const [subjects, setSubjects] = React.useState<Subject[]>([]);
  const [locationOpen, setLocationOpen] = React.useState(Boolean(city || country));
  const resultsRef = React.useRef<HTMLDivElement>(null);

  // --- URL state -------------------------------------------------------------
  const setParams = React.useCallback(
    (patch: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(window.location.search);
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      if (resetPage) next.delete('page');
      if (next.get('sort') === 'relevance') next.delete('sort');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  // Text inputs: show keystrokes immediately, write to the URL after 300 ms.
  const [text, setText] = React.useState(q);
  const [cityText, setCityText] = React.useState(city);
  const pushedQ = React.useRef(q);
  const pushedCity = React.useRef(city);
  const pushQ = useDebouncedCallback((v) => {
    pushedQ.current = v.trim();
    setParams({ q: v.trim() || null });
  });
  const pushCity = useDebouncedCallback((v) => {
    pushedCity.current = v.trim();
    setParams({ city: v.trim() || null });
  });
  // Keep the inputs in sync when the URL changes from elsewhere (Clear filters, back button).
  React.useEffect(() => {
    if (q !== pushedQ.current) {
      pushedQ.current = q;
      setText(q);
    }
  }, [q]);
  React.useEffect(() => {
    if (city !== pushedCity.current) {
      pushedCity.current = city;
      setCityText(city);
    }
  }, [city]);

  // --- data --------------------------------------------------------------------
  const firstRun = React.useRef(true);
  React.useEffect(() => {
    if (firstRun.current && key === initialKey && retry === 0) {
      firstRun.current = false;
      return; // the server already rendered this exact search
    }
    firstRun.current = false;
    const controller = new AbortController();
    setLoading(true);
    api<TutorSearchResult>(`/api/tutors${key ? `?${key}` : ''}`, { signal: controller.signal })
      .then((data) => {
        setResult(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [key, initialKey, retry]);

  React.useEffect(() => {
    loadSubjects()
      .then(setSubjects)
      .catch(() => setSubjects([]));
  }, []);
  const subject = subjects.find((s) => s.id === subjectId) ?? (subjectId ? { id: subjectId, name: 'Selected subject' } : null);

  // --- render --------------------------------------------------------------------
  const hasFilters = FILTER_KEYS.some((k) => searchParams.has(k));
  const pageCount = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const clearAll = () => {
    pushedQ.current = '';
    pushedCity.current = '';
    setText('');
    setCityText('');
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className="space-y-8">
      <section aria-label="Search" className="space-y-3">
        <SearchBox
          value={text}
          onChange={(v) => {
            setText(v);
            pushQ(v);
          }}
          subject={subject}
          onSelectSubject={(s) => {
            // A chosen subject replaces the free text that found it.
            pushedQ.current = '';
            setText('');
            setParams({ subjectId: String(s.id), q: null });
          }}
          onClearSubject={() => setParams({ subjectId: null })}
        />

        <button
          type="button"
          onClick={() => setLocationOpen((o) => !o)}
          aria-expanded={locationOpen}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ink sm:hidden"
        >
          <MapPin className="h-4 w-4 text-primary" aria-hidden />
          Location{city || country ? ` · ${[city, country].filter(Boolean).join(', ')}` : ''}
          <ChevronDown className={cn('h-4 w-4 transition-transform', locationOpen && 'rotate-180')} aria-hidden />
        </button>
        <div className={cn('grid gap-3 sm:grid-cols-2', !locationOpen && 'hidden sm:grid')}>
          <label className="block">
            <span className="sr-only">Country</span>
            <Select className={KIT_SELECT_BG} value={country} onChange={(e) => setParams({ country: e.target.value || null })}>
              <option value="">Any country</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </label>
          <label className="block">
            <span className="sr-only">City</span>
            <Input
              value={cityText}
              placeholder="City, e.g. Lahore"
              autoComplete="address-level2"
              onChange={(e) => {
                setCityText(e.target.value);
                pushCity(e.target.value);
              }}
            />
          </label>
        </div>
      </section>

      <section aria-label="Results" ref={resultsRef} className="scroll-mt-24 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className="text-sm text-muted">
            {result && !error ? (
              <>
                <span className="font-semibold text-ink">{result.total}</span>{' '}
                {result.total === 1 ? 'tutor' : 'tutors'} found
              </>
            ) : loading ? (
              'Searching…'
            ) : null}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2.5 text-sm text-ink">
              <Switch
                checked={verifiedOnly}
                onCheckedChange={(on) => setParams({ verifiedOnly: on ? 'true' : null })}
                aria-label="Documents reviewed only"
              />
              Documents reviewed only
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              Sort
              <Select
                value={sort}
                onChange={(e) => setParams({ sort: e.target.value })}
                className={cn(KIT_SELECT_BG, 'h-10 w-auto min-w-[11rem] text-sm')}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </div>

        {error ? (
          <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-6 py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-danger" aria-hidden />
            <p className="font-medium text-ink">We couldn&apos;t load tutors.</p>
            <p className="text-sm text-muted">{error}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="secondary" onClick={() => setRetry((n) => n + 1)} loading={loading}>
                Try again
              </Button>
              {hasFilters && (
                <Button variant="ghost" onClick={clearAll}>
                  Clear filters
                </Button>
              )}
            </div>
          </div>
        ) : !result ? (
          <TutorGridSkeleton />
        ) : result.items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={<SearchX className="h-6 w-6" />}
              title="No tutors match"
              description="Try removing a filter or searching for something broader."
              action={<Button onClick={clearAll}>Clear filters</Button>}
            />
          ) : (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No published tutors yet"
              description="Tutors are setting up their profiles. Please check back soon."
              action={<Button href="/">Back to home</Button>}
            />
          )
        ) : (
          <div aria-busy={loading} className={cn('transition-opacity duration-200', loading && 'pointer-events-none opacity-60')}>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((t) => (
                <li key={t.tutor_id}>
                  <TutorCard tutor={t} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {result && !error && (
          <Pagination
            page={result.page}
            pageCount={pageCount}
            onChange={(p) => {
              setParams({ page: p > 1 ? String(p) : null }, false);
              resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        )}
      </section>
    </div>
  );
}

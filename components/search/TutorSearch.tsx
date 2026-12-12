'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { AlertTriangle, History, SearchX, SlidersHorizontal, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Select } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Sheet } from '@/components/ui/Sheet';
import { SearchBox, loadSubjects } from '@/components/search/SearchBox';
import { TutorCard } from '@/components/search/TutorCard';
import { TutorGridSkeleton } from '@/components/search/TutorCardSkeleton';
import {
  FiltersPanel,
  activeFilters,
  filtersFromParams,
  filtersToParams,
  type ActiveFilter,
  type FilterValues,
} from '@/components/search/FiltersPanel';
import { api, ApiError } from '@/lib/fetcher';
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
const FILTER_KEYS = [
  'q', 'subjectId', 'country', 'city', 'verifiedOnly', 'level', 'mode', 'minFee', 'maxFee', 'minRating',
  'page', 'pageSize', 'sort',
];
const LAST_SEARCH_KEY = 'tutormatch:lastSearch';

/**
 * Runs `fn` only after calls stop for `delay` ms (typing, dragging a slider).
 * `.cancel()` drops a pending call, e.g. when a newer action makes it stale.
 */
function useDebounced<A extends unknown[]>(fn: (...args: A) => void, delay = 300) {
  const ref = React.useRef(fn);
  ref.current = fn;
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  React.useEffect(() => () => clearTimeout(timer.current), []);
  return React.useMemo(() => {
    const call = (...args: A) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => ref.current(...args), delay);
    };
    call.cancel = () => clearTimeout(timer.current);
    return call;
  }, [delay]);
}

/** Current URL params with `patch` applied (null removes a key). Changing a filter resets the page. */
function withPatch(patch: Record<string, string | null>, resetPage = true): URLSearchParams {
  const next = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(patch)) {
    if (v) next.set(k, v);
    else next.delete(k);
  }
  if (resetPage) next.delete('page');
  if (next.get('sort') === 'relevance') next.delete('sort');
  return next;
}

/** Only the number of matches, for "Show 24 results" and the empty-result suggestions. */
async function countFor(params: URLSearchParams, signal?: AbortSignal): Promise<number> {
  const p = new URLSearchParams(params);
  p.set('pageSize', '1');
  p.delete('page');
  const data = await api<TutorSearchResult>(`/api/tutors?${p.toString()}`, { signal });
  return data.total;
}

const sameValue = (a: unknown, b: unknown) =>
  typeof a === 'string' && typeof b === 'string' ? a.trim() === b.trim() : a === b;

/**
 * Tutor discovery + advanced filters (Features 5 and 6). The URL query string is the single
 * source of truth: every control writes to it, and the results are (re)loaded from
 * GET /api/tutors whenever it changes. The first page arrives server-rendered (`initial`).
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
  // Update the URL in the browser only: useSearchParams() follows history.replaceState (Next 14.1+),
  // so no server re-render is needed; results come from GET /api/tutors.
  const replaceUrl = React.useCallback((url: string) => window.history.replaceState(null, '', url), []);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = searchParams.toString();

  const q = searchParams.get('q') ?? '';
  const sort = searchParams.get('sort') ?? 'relevance';
  const subjectId = Number(searchParams.get('subjectId')) || null;
  const filters = React.useMemo(() => filtersFromParams(new URLSearchParams(key)), [key]);

  const [result, setResult] = React.useState<TutorSearchResult | null>(initial);
  const [error, setError] = React.useState<string | null>(initialError);
  const [loading, setLoading] = React.useState(false);
  const [retry, setRetry] = React.useState(0);
  const [subjects, setSubjects] = React.useState<Subject[]>([]);
  const resultsRef = React.useRef<HTMLDivElement>(null);

  // --- URL state -------------------------------------------------------------
  const setParams = React.useCallback(
    (patch: Record<string, string | null>, resetPage = true) => {
      const qs = withPatch(patch, resetPage).toString();
      replaceUrl(qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname, replaceUrl],
  );

  // Free text: show keystrokes immediately, write to the URL after 300 ms.
  const [text, setText] = React.useState(q);
  const pushedQ = React.useRef(q);
  const pushQ = useDebounced((v: string) => {
    pushedQ.current = v.trim();
    setParams({ q: v.trim() || null });
  });
  React.useEffect(() => {
    if (q !== pushedQ.current) {
      pushedQ.current = q;
      setText(q);
    }
  }, [q]);

  // Desktop filters apply live. Typing a city and dragging the price slider are shown at once
  // but written to the URL only after a pause (`pending`), so we don't search on every pixel.
  const [pending, setPending] = React.useState<Partial<FilterValues>>({});
  const pendingRef = React.useRef<Partial<FilterValues>>({});
  const commitPending = useDebounced(() => setParams(filtersToParams(pendingRef.current)));
  React.useEffect(() => {
    // Once the URL has caught up, drop the pending values it now contains.
    const left = Object.fromEntries(
      Object.entries(pendingRef.current).filter(([k, v]) => !sameValue(filters[k as keyof FilterValues], v)),
    ) as Partial<FilterValues>;
    pendingRef.current = left;
    setPending(left);
  }, [filters]);
  const liveFilters = { ...filters, ...pending };
  const changeLive = (patch: Partial<FilterValues>) => {
    if ('city' in patch || 'minFee' in patch || 'maxFee' in patch) {
      pendingRef.current = { ...pendingRef.current, ...patch };
      setPending(pendingRef.current);
      commitPending();
    } else {
      setParams(filtersToParams(patch));
    }
  };

  // Mobile: the sheet edits a draft; "Show N results" applies it, closing discards it.
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<FilterValues>(filters);
  const [draftTotal, setDraftTotal] = React.useState<number | null>(null);
  const openSheet = () => {
    setDraft(filters);
    setDraftTotal(result?.total ?? null);
    setSheetOpen(true);
  };
  const countDraft = useDebounced((d: FilterValues, signal: AbortSignal) => {
    countFor(withPatch(filtersToParams(d)), signal)
      .then(setDraftTotal)
      .catch(() => {
        if (!signal.aborted) setDraftTotal(null);
      });
  });
  React.useEffect(() => {
    if (!sheetOpen) return;
    const controller = new AbortController();
    countDraft(draft, controller.signal);
    return () => controller.abort();
  }, [draft, sheetOpen, countDraft]);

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
  const subject =
    subjects.find((s) => s.id === subjectId) ?? (subjectId ? { id: subjectId, name: 'Selected subject' } : null);

  // --- remember the last search (localStorage is optional: private mode may block it) ---
  const [lastSearch, setLastSearch] = React.useState<string | null>(null);
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_SEARCH_KEY);
      if (!window.location.search && saved) setLastSearch(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);
  React.useEffect(() => {
    const toSave = new URLSearchParams(key);
    toSave.delete('page');
    const s = toSave.toString();
    if (!s) return;
    setLastSearch(null);
    try {
      localStorage.setItem(LAST_SEARCH_KEY, s);
    } catch {
      /* storage unavailable */
    }
  }, [key]);

  // --- empty-result suggestions: what removing each filter would give ---
  const chips = activeFilters(filters);
  const [suggestions, setSuggestions] = React.useState<(ActiveFilter & { count: number })[]>([]);
  const isEmpty = !!result && result.total === 0 && !error;
  React.useEffect(() => {
    setSuggestions([]);
    if (!isEmpty || chips.length === 0) return;
    const controller = new AbortController();
    Promise.all(
      chips.map((c) =>
        countFor(withPatch(filtersToParams(c.clear)), controller.signal)
          .then((count) => ({ ...c, count }))
          .catch(() => ({ ...c, count: 0 })),
      ),
    ).then((list) => {
      if (!controller.signal.aborted) setSuggestions(list.filter((s) => s.count > 0).sort((a, b) => b.count - a.count));
    });
    return () => controller.abort();
    // chips is derived from `key`, so `key` covers it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, isEmpty]);

  // --- render --------------------------------------------------------------------
  const hasFilters = FILTER_KEYS.some((k) => searchParams.has(k));
  const pageCount = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const clearAll = () => {
    pushQ.cancel();
    commitPending.cancel();
    pushedQ.current = '';
    setText('');
    pendingRef.current = {};
    setPending({});
    replaceUrl(pathname);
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
            // A chosen subject replaces the free text that found it. Cancel the text that is
            // still waiting to be written, or it would land later and overwrite this choice.
            pushQ.cancel();
            pushedQ.current = '';
            setText('');
            setParams({ subjectId: String(s.id), q: null });
          }}
          onClearSubject={() => setParams({ subjectId: null })}
        />
        {lastSearch && (
          <Chip onClick={() => replaceUrl(`${pathname}?${lastSearch}`)}>
            <History className="h-4 w-4 text-primary" aria-hidden />
            Restore my last search
          </Chip>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-soft">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg text-ink">Filters</h2>
              {chips.length > 0 && (
                <button
                  type="button"
                  onClick={() => setParams(filtersToParams(chips.reduce((acc, c) => ({ ...acc, ...c.clear }), {})))}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
            <FiltersPanel values={liveFilters} onChange={changeLive} />
          </div>
        </aside>

        <section aria-label="Results" ref={resultsRef} className="scroll-mt-24 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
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
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="h-10 lg:hidden"
                onClick={openSheet}
                leftIcon={<SlidersHorizontal className="h-4 w-4" />}
              >
                Filters
                {chips.length > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-primary-ink">
                    {chips.length}
                  </span>
                )}
              </Button>
              <label className="flex items-center gap-2 text-sm text-muted">
                <span className="hidden sm:inline">Sort</span>
                <Select
                  aria-label="Sort results"
                  value={sort}
                  onChange={(e) => setParams({ sort: e.target.value })}
                  className={cn(KIT_SELECT_BG, 'h-10 w-auto min-w-[10.5rem] text-sm')}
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

          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
              {chips.map((c) => (
                <Chip
                  key={c.key}
                  selected
                  removable
                  onRemove={() => setParams(filtersToParams(c.clear))}
                  aria-label={`Filter: ${c.label}`}
                  className="h-8 text-xs"
                >
                  {c.label}
                </Chip>
              ))}
              <button type="button" onClick={clearAll} className="ml-1 text-sm font-medium text-primary hover:underline">
                Clear all
              </button>
            </div>
          )}

          {error ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-6 py-12 text-center"
            >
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
                description={
                  suggestions.length
                    ? 'Try loosening one of these filters:'
                    : 'Try removing a filter or searching for something broader.'
                }
                action={
                  <div className="flex flex-col items-center gap-3">
                    {suggestions.length > 0 && (
                      <ul className="flex flex-col items-center gap-2">
                        {suggestions.slice(0, 3).map((s) => (
                          <li key={s.key}>
                            <button
                              type="button"
                              onClick={() => setParams(filtersToParams(s.clear))}
                              className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink hover:border-primary hover:text-primary"
                            >
                              Remove &ldquo;{s.label}&rdquo; to see {s.count} {s.count === 1 ? 'tutor' : 'tutors'}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Button onClick={clearAll}>Clear all filters</Button>
                  </div>
                }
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
            <div
              aria-busy={loading}
              className={cn('transition-opacity duration-200', loading && 'pointer-events-none opacity-60')}
            >
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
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

      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Filters"
        footer={
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => setDraft({ ...draft, ...activeFilters(draft).reduce((a, c) => ({ ...a, ...c.clear }), {}) })}>
              Reset
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                setParams(filtersToParams(draft));
                setSheetOpen(false);
              }}
            >
              {draftTotal === null ? 'Show results' : `Show ${draftTotal} ${draftTotal === 1 ? 'result' : 'results'}`}
            </Button>
          </div>
        }
      >
        <FiltersPanel values={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />
      </Sheet>
    </div>
  );
}

'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MessageSquareQuote } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StarRating } from '@/components/ui/StarRating';
import { api, ApiError } from '@/lib/fetcher';
import { timeAgo } from '@/lib/format';
import type { PublicReview } from '@/lib/types';
import type { ReviewSummary } from '@/lib/reviews';

type Data = { reviews: PublicReview[]; summary: ReviewSummary; hasMore: boolean };

/** One review; long comments fold behind "Read more". */
function ReviewItem({ r, index }: { r: PublicReview; index: number }) {
  const reduce = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const long = (r.comment?.length ?? 0) > 280;
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.04, duration: 0.25 }}
      className="space-y-1.5 py-4"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-medium text-ink">{r.reviewer_first_name || 'A student'}</span>
        <StarRating value={r.rating} size={14} />
        <span className="text-xs text-muted">{timeAgo(r.created_at)}</span>
      </div>
      {r.comment && (
        <p className="whitespace-pre-line text-sm text-ink/90">
          {long && !open ? `${r.comment.slice(0, 280).trimEnd()}…` : r.comment}
          {long && (
            <button type="button" onClick={() => setOpen((o) => !o)} className="ml-1 font-medium text-primary hover:underline">
              {open ? 'Show less' : 'Read more'}
            </button>
          )}
        </p>
      )}
    </motion.li>
  );
}

/** Average, count and 5→1 distribution bars (bars grow in on first view). */
export function ReviewSummaryCard({ summary }: { summary: ReviewSummary }) {
  const reduce = useReducedMotion();
  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="text-center sm:pr-6">
        <p className="font-display text-5xl text-ink">{summary.avg.toFixed(1)}</p>
        <StarRating value={summary.avg} size={18} className="justify-center" />
        <p className="mt-1 text-sm text-muted">
          {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
        </p>
      </div>
      <ul className="space-y-1.5" aria-label="Rating distribution">
        {([5, 4, 3, 2, 1] as const).map((star) => {
          const n = summary.distribution[star];
          const pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
          return (
            <li key={star} className="flex items-center gap-3 text-sm">
              <span className="w-10 shrink-0 text-muted">{star} ★</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                <motion.span
                  className="block h-full rounded-full bg-accent"
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </span>
              <span className="w-12 shrink-0 text-right text-muted">
                {pct}%<span className="sr-only"> ({n})</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Reviews on the tutor's public profile (Feature 10). Default export + `{ tutorId }` are the shared contract.
 * Data: GET /api/reviews (public view — reviewer first names only).
 */
export default function ReviewsSection({ tutorId }: { tutorId: string }) {
  const [data, setData] = React.useState<Data | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const [loadingMore, setLoadingMore] = React.useState(false);

  const load = React.useCallback(async () => {
    setError(null);
    try {
      setData(await api<Data>(`/api/reviews?tutorId=${tutorId}&page=1`));
      setPage(1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load reviews.');
    }
  }, [tutorId]);
  React.useEffect(() => {
    load();
  }, [load]);

  const loadMore = async () => {
    if (!data) return;
    setLoadingMore(true);
    try {
      const next = await api<Data>(`/api/reviews?tutorId=${tutorId}&page=${page + 1}`);
      setData({ ...next, reviews: [...data.reviews, ...next.reviews] });
      setPage(page + 1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load more reviews.');
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24 space-y-4">
      <h2 id="reviews-title" className="font-display text-2xl text-ink">
        Reviews
      </h2>
      {error && !data ? (
        <p role="alert" className="rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-ink">
          {error}{' '}
          <button type="button" onClick={load} className="font-medium text-primary underline">
            Try again
          </button>
        </p>
      ) : !data ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading reviews">
          <Skeleton className="h-24" />
          <Skeleton className="h-16" />
        </div>
      ) : data.summary.count === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote className="h-6 w-6" />}
          title="No reviews yet"
          description="Be the first to leave one after your lesson."
        />
      ) : (
        <Card className="p-5 sm:p-6">
          <ReviewSummaryCard summary={data.summary} />
          <ul className="mt-4 divide-y divide-line border-t border-line">
            {data.reviews.map((r, i) => (
              <ReviewItem key={r.id} r={r} index={i} />
            ))}
          </ul>
          {data.hasMore && (
            <div className="pt-4 text-center">
              <Button variant="secondary" onClick={loadMore} loading={loadingMore}>
                Load more reviews
              </Button>
            </div>
          )}
        </Card>
      )}
    </section>
  );
}

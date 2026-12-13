import type { Metadata } from 'next';
import { AlertTriangle, MessageSquareQuote } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { StarRating } from '@/components/ui/StarRating';
import { ReviewSummaryCard } from '@/components/reviews/ReviewsSection';
import { requirePageRole } from '@/lib/auth';
import { tutorReviews } from '@/lib/reviews';
import { createClient } from '@/lib/supabase/server';
import { timeAgo } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My reviews' };

/** Tiny inline-SVG line of the average rating per month (1–5 scale). */
function Sparkline({ points }: { points: { month: string; avg: number; count: number }[] }) {
  const w = 280;
  const h = 64;
  const pad = 6;
  const x = (i: number) => (points.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (points.length - 1));
  const y = (v: number) => h - pad - ((v - 1) / 4) * (h - 2 * pad);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.avg).toFixed(1)}`).join(' ');
  const label = points.map((p) => `${p.month}: ${p.avg.toFixed(1)}`).join(', ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-16 w-full max-w-xs" role="img" aria-label={`Average rating by month: ${label}`}>
      <path d={d} fill="none" stroke="rgb(var(--primary))" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={p.month} cx={x(i)} cy={y(p.avg)} r={3} fill="rgb(var(--accent))">
          <title>{`${p.month}: ${p.avg.toFixed(1)} (${p.count})`}</title>
        </circle>
      ))}
    </svg>
  );
}

/** /tutor/reviews — reviews the tutor has received (Feature 10). Read-only. */
export default async function TutorReviewsPage() {
  const { user } = await requirePageRole(['tutor'], '/tutor/reviews');
  const result = await tutorReviews(createClient(), user.id, 1, 50);

  return (
    <div>
      <PageHeader eyebrow="Tutor" title="My reviews" description="What your students say after completed lessons. Only their first name is shown." />
      {result.error ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl border border-danger/30 bg-danger/5 p-5 text-sm text-ink">
          <AlertTriangle className="h-5 w-5 text-danger" aria-hidden />
          We couldn&apos;t load your reviews. Please refresh the page.
        </p>
      ) : !result.summary || result.summary.count === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote className="h-6 w-6" />}
          title="No reviews yet"
          description="Students can review a lesson once it is marked completed. Reviews appear here and on your profile."
        />
      ) : (
        <div className="space-y-6">
          <Card className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <ReviewSummaryCard summary={result.summary} />
            {result.monthly && result.monthly.length > 0 && (
              <div className="lg:border-l lg:border-line lg:pl-6">
                <p className="mb-1 text-sm font-medium text-ink">Average by month</p>
                <Sparkline points={result.monthly} />
              </div>
            )}
          </Card>
          <Card>
            <ul className="divide-y divide-line">
              {(result.reviews ?? []).map((r) => (
                <li key={r.id} className="space-y-1.5 p-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium text-ink">{r.reviewer_first_name || 'A student'}</span>
                    <StarRating value={r.rating} size={14} />
                    <span className="text-xs text-muted">{timeAgo(r.created_at)}</span>
                  </div>
                  {r.comment && <p className="whitespace-pre-line text-sm text-ink/90">{r.comment}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}

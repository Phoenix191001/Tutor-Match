import type { SupabaseClient } from '@supabase/supabase-js';
import { REVIEWS_PAGE_SIZE } from '@/lib/validation/review';
import type { PublicReview } from '@/lib/types';

/**
 * Reviews for one tutor (Feature 10), read from the public view `public_reviews`
 * (reviewer FIRST name only — no last names or emails). Shared by GET /api/reviews and /tutor/reviews.
 */
export type ReviewSummary = { avg: number; count: number; distribution: Record<1 | 2 | 3 | 4 | 5, number> };

export function summarize(ratings: number[]): ReviewSummary {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as ReviewSummary['distribution'];
  for (const r of ratings) if (r >= 1 && r <= 5) distribution[r as 1 | 2 | 3 | 4 | 5] += 1;
  const count = ratings.length;
  const avg = count ? Math.round((ratings.reduce((a, b) => a + b, 0) / count) * 100) / 100 : 0;
  return { avg, count, distribution };
}

/** Average rating per month (oldest first) for the tutor's trend sparkline. */
export function monthlyAverages(rows: { rating: number; created_at: string }[]) {
  const byMonth = new Map<string, number[]>();
  for (const r of rows) {
    const key = r.created_at.slice(0, 7); // YYYY-MM
    byMonth.set(key, [...(byMonth.get(key) ?? []), r.rating]);
  }
  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, list]) => ({ month, avg: list.reduce((a, b) => a + b, 0) / list.length, count: list.length }));
}

export async function tutorReviews(supabase: SupabaseClient, tutorId: string, page = 1, pageSize = REVIEWS_PAGE_SIZE) {
  const from = (page - 1) * pageSize;
  const [list, all] = await Promise.all([
    supabase
      .from('public_reviews')
      .select('id, tutor_id, rating, comment, created_at, reviewer_first_name')
      .eq('tutor_id', tutorId)
      .order('created_at', { ascending: false })
      .range(from, from + pageSize), // one extra row tells us if there is another page
    supabase.from('public_reviews').select('rating, created_at').eq('tutor_id', tutorId).limit(5000),
  ]);
  if (list.error && list.error.code !== 'PGRST103') return { error: list.error };
  if (all.error) return { error: all.error };
  const rows = (list.data ?? []) as PublicReview[];
  const ratings = (all.data ?? []) as { rating: number; created_at: string }[];
  return {
    reviews: rows.slice(0, pageSize),
    hasMore: rows.length > pageSize,
    summary: summarize(ratings.map((r) => r.rating)),
    monthly: monthlyAverages(ratings),
  };
}

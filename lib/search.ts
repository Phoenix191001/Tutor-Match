import type { SupabaseClient } from '@supabase/supabase-js';
import { PAGE_SIZE } from '@/lib/constants';
import type { TutorDirectoryRow, TutorSearchParams, TutorSearchResult } from '@/lib/types';

/**
 * Tutor search (Feature 5). Shared by GET /api/tutors and the server-rendered /tutors page.
 * Reads ONLY the public view `tutor_directory` (published tutors, safe columns).
 */

type DbError = { code?: string; message?: string };
export type SearchOutcome = { data: TutorSearchResult; error?: undefined } | { data?: undefined; error: DbError };

/** Remove characters that have a meaning in PostgREST filter strings or LIKE patterns. */
function clean(text: string): string {
  return text
    .replace(/[%_,()"\\*:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

type Order = { column: string; ascending: boolean }[];

const ORDERS: Record<Exclude<NonNullable<TutorSearchParams['sort']>, 'relevance'>, Order> = {
  rating: [
    { column: 'rating_avg', ascending: false },
    { column: 'rating_count', ascending: false },
  ],
  fee_asc: [{ column: 'hourly_fee', ascending: true }],
  fee_desc: [{ column: 'hourly_fee', ascending: false }],
  newest: [{ column: 'created_at', ascending: false }],
};
// "Best match": verified tutors first (handled by two queries below), then rating, then newest.
const RELEVANCE_ORDER: Order = [
  { column: 'rating_avg', ascending: false },
  { column: 'rating_count', ascending: false },
  { column: 'created_at', ascending: false },
];

export async function searchTutors(
  supabase: SupabaseClient,
  params: TutorSearchParams,
): Promise<SearchOutcome> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  // Free text: also match subject names ("math" -> Mathematics) through a small lookup.
  const q = params.q ? clean(params.q) : '';
  let textFilter: string | null = null;
  if (q) {
    const { data: subjects, error } = await supabase.from('subjects').select('id').ilike('name', `%${q}%`);
    if (error) return { error };
    const ids = (subjects ?? []).map((s: { id: number }) => s.id);
    const parts = ['full_name', 'headline', 'city', 'country'].map((col) => `${col}.ilike."%${q}%"`);
    if (ids.length) parts.push(`subject_ids.ov.{${ids.join(',')}}`);
    textFilter = parts.join(',');
  }
  const country = params.country ? clean(params.country) : '';
  const city = params.city ? clean(params.city) : '';

  /** Build one query with every filter applied. `verified` narrows to verified / not verified. */
  const build = (verified: 'only' | 'exclude' | 'any', order: Order, head = false) => {
    let query = supabase.from('tutor_directory').select('*', { count: 'exact', head });
    if (textFilter) query = query.or(textFilter);
    if (params.subjectId) query = query.contains('subject_ids', [params.subjectId]);
    if (country) query = query.ilike('country', country);
    if (city) query = query.ilike('city', city);
    if (params.level) query = query.contains('levels', [params.level]);
    // 'online' also matches tutors who teach both ways; same for 'in_person'.
    if (params.mode) query = query.in('teaching_mode', [params.mode, 'both']);
    if (params.minFee !== undefined) query = query.gte('hourly_fee', params.minFee);
    if (params.maxFee !== undefined) query = query.lte('hourly_fee', params.maxFee);
    if (params.minRating !== undefined) query = query.gte('rating_avg', params.minRating);
    if (verified === 'only') query = query.eq('verification_status', 'verified');
    if (verified === 'exclude') query = query.neq('verification_status', 'verified');
    for (const o of order) query = query.order(o.column, { ascending: o.ascending });
    return query.order('tutor_id', { ascending: true }); // stable order for pagination
  };

  /** Fetch rows [a..b]. A range past the end is not an error for us: return no rows + the count. */
  const fetchRange = async (verified: 'only' | 'exclude' | 'any', order: Order, a: number, b: number) => {
    const res = await build(verified, order).range(a, b);
    if (res.error?.code !== 'PGRST103') {
      return { rows: (res.data ?? []) as TutorDirectoryRow[], count: res.count ?? 0, error: res.error };
    }
    const head = await build(verified, order, true);
    return { rows: [] as TutorDirectoryRow[], count: head.count ?? 0, error: head.error };
  };

  const sort = params.sort ?? 'relevance';

  if (sort !== 'relevance' || params.verifiedOnly) {
    const order = sort === 'relevance' ? RELEVANCE_ORDER : ORDERS[sort];
    const res = await fetchRange(params.verifiedOnly ? 'only' : 'any', order, from, to);
    if (res.error) return { error: res.error };
    return { data: { items: res.rows, total: res.count, page, pageSize } };
  }

  // Relevance: verified tutors first. Page through the verified list, then continue into the rest.
  const verified = await fetchRange('only', RELEVANCE_ORDER, from, to);
  if (verified.error) return { error: verified.error };
  const items = verified.rows;

  const restTo = to - verified.count;
  const rest =
    restTo >= 0
      ? await fetchRange('exclude', RELEVANCE_ORDER, Math.max(0, from - verified.count), restTo)
      : await build('exclude', RELEVANCE_ORDER, true).then((r) => ({ rows: [], count: r.count ?? 0, error: r.error }));
  if (rest.error) return { error: rest.error };
  items.push(...rest.rows);

  return { data: { items, total: verified.count + rest.count, page, pageSize } };
}

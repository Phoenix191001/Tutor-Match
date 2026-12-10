import { createClient } from '@/lib/supabase/server';
import { dbError, ok } from '@/lib/api';
import type { Subject } from '@/lib/types';

/** GET /api/subjects -> { subjects } (public, cached by the CDN for an hour) */
export async function GET() {
  const { data, error } = await createClient().from('subjects').select('id, name').order('name');
  if (error) return dbError(error);
  const res = ok({ subjects: (data ?? []) as Subject[] });
  res.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res;
}

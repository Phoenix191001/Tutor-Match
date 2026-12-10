import { createClient } from '@/lib/supabase/server';
import { dbError, fail, ok } from '@/lib/api';
import { searchTutors } from '@/lib/search';
import { parseSearchParams } from '@/lib/validation/search';

export const dynamic = 'force-dynamic';

/** GET /api/tutors?q=&subjectId=&country=&city=&verifiedOnly=&sort=&page=&pageSize= -> TutorSearchResult */
export async function GET(req: Request) {
  const parsed = parseSearchParams(new URL(req.url).searchParams);
  if (!parsed.ok) return fail('validation', parsed.message, 400);
  const result = await searchTutors(createClient(), parsed.data);
  if (result.error) return dbError(result.error);
  return ok(result.data);
}

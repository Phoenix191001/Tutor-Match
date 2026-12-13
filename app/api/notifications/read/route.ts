import { NextResponse } from 'next/server';
import { z } from 'zod';
import { dbError, ok, parseBody, requireUser } from '@/lib/api';

export const dynamic = 'force-dynamic';

const schema = z.object({ ids: z.array(z.string().uuid()).max(100).optional() }).default({});

/** POST /api/notifications/read { ids? } -> { unreadCount }  (no ids = mark all read). Own rows only (RLS). */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(schema, await req.json().catch(() => ({})));
  if (!parsed.ok) return parsed.res;
  const { supabase, user } = auth;

  let update = supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', user.id).is('read_at', null);
  const ids = parsed.data?.ids;
  if (ids?.length) update = update.in('id', ids);
  const { error } = await update;
  if (error) return dbError(error);

  const { count, error: countError } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .is('read_at', null);
  if (countError) return dbError(countError);
  return ok({ unreadCount: count ?? 0 });
}

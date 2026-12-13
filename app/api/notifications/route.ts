import { NextResponse } from 'next/server';
import { dbError, ok, requireUser } from '@/lib/api';
import type { NotificationRow } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * GET /api/notifications?unread=1 -> { notifications: NotificationRow[], unreadCount }
 * The signed-in user's own notifications (RLS), newest first, max 50. Rows are written by DB triggers
 * (booking requested/accepted/declined/cancelled, review received, documents reviewed).
 */
export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;
  const unreadOnly = ['1', 'true'].includes(new URL(req.url).searchParams.get('unread') ?? '');

  let query = supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);
  if (unreadOnly) query = query.is('read_at', null);
  const [list, unread] = await Promise.all([
    query,
    supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('read_at', null),
  ]);
  if (list.error) return dbError(list.error);
  if (unread.error) return dbError(unread.error);
  return ok({ notifications: (list.data ?? []) as NotificationRow[], unreadCount: unread.count ?? 0 });
}

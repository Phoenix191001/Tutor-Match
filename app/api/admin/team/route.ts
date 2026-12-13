import { NextResponse } from 'next/server';
import { dbError, fail, ok, parseBody, requireRole } from '@/lib/api';
import { setAdminSchema } from '@/lib/validation/admin';
import type { UserRole } from '@/lib/types';

export type TeamMember = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_super_admin: boolean;
  created_at: string;
};

/** Only the super admin may manage admins. The database functions check this again. */
async function requireSuperAdmin() {
  const auth = await requireRole(['admin']);
  if (auth instanceof NextResponse) return auth;
  if (!auth.profile.is_super_admin) return fail('forbidden', 'Only the super admin can manage admins.', 403);
  return auth;
}

/** GET /api/admin/team?q= — search users by email or name (super admin). */
export async function GET(req: Request) {
  const auth = await requireSuperAdmin();
  if (auth instanceof NextResponse) return auth;
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 100);
  const { data, error } = await auth.supabase.rpc('admin_list_users', { p_query: q });
  if (error) return dbError(error);
  return ok({ users: (data ?? []) as TeamMember[] });
}

/** POST /api/admin/team { userId, makeAdmin } — promote to admin or demote to student (super admin). */
export async function POST(req: Request) {
  const auth = await requireSuperAdmin();
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(setAdminSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { userId, makeAdmin } = parsed.data;
  if (userId === auth.user.id) return fail('forbidden', 'You cannot change your own role.', 403);

  const { data, error } = await auth.supabase.rpc('set_admin', { p_user: userId, p_make_admin: makeAdmin });
  if (error) {
    if (error.code === 'P0002') return fail('not_found', 'That user was not found.', 404);
    if (error.message?.includes('tutor accounts')) {
      return fail('forbidden', 'Tutor accounts cannot be admins. Use a separate account.', 403);
    }
    return dbError(error);
  }
  return ok({ role: data as UserRole });
}

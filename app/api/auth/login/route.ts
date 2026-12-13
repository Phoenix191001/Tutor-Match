import { ok, parseBody } from '@/lib/api';
import { homeForRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { UserRole } from '@/lib/types';
import { loginSchema, safeNextPath } from '@/lib/validation/auth';
import { authError } from '../_lib/helpers';

/**
 * POST /api/auth/login  (public)
 * Signs in with email + password; the Supabase server client writes the session cookie.
 * Responds with where to go next: the `next` path if it is a safe relative path, else the role home.
 */
export async function POST(req: Request) {
  const parsed = parseBody(loginSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { email, password, next } = parsed.data;

  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  // Same message for "no such user" and "wrong password" (no account enumeration).
  if (error || !data.user) return authError(error ?? {}, 'Email or password is incorrect.', 401);

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
  const role = (profile?.role ?? 'student') as UserRole;

  return ok({ redirectTo: safeNextPath(next) ?? homeForRole(role) });
}

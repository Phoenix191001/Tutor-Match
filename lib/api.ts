import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { ZodSchema } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { ErrorCode, Profile, UserRole } from '@/lib/types';

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(code: ErrorCode, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export type AuthContext = { supabase: SupabaseClient; user: User; profile: Profile };

export async function requireUser(): Promise<AuthContext | NextResponse> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail('unauthenticated', 'Please log in to continue.', 401);
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) return fail('unauthenticated', 'Your account is not set up yet.', 401);
  return { supabase, user, profile: profile as Profile };
}

export async function requireRole(roles: UserRole[]): Promise<AuthContext | NextResponse> {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  if (!roles.includes(auth.profile.role)) {
    return fail('forbidden', 'You do not have access to this.', 403);
  }
  return auth;
}

export function parseBody<T>(
  schema: ZodSchema<T>,
  body: unknown,
): { ok: true; data: T } | { ok: false; res: NextResponse } {
  const result = schema.safeParse(body);
  if (result.success) return { ok: true, data: result.data };
  const first = result.error.issues[0];
  const where = first?.path?.length ? `${first.path.join('.')}: ` : '';
  return { ok: false, res: fail('validation', `${where}${first?.message ?? 'Invalid input'}`, 400) };
}

/** Maps a Supabase/Postgres error to a safe API response (never leak raw DB text). */
export function dbError(error: { code?: string; message?: string } | null | undefined) {
  const code = error?.code;
  if (code === '23P01' || code === '23505') {
    return fail('conflict', 'That was just taken. Please choose another option.', 409);
  }
  if (code === '42501' || code === 'P0001') {
    return fail('forbidden', 'You are not allowed to do that.', 403);
  }
  console.error('[api] database error', code, error?.message);
  return fail('server', 'Something went wrong. Please try again.', 500);
}

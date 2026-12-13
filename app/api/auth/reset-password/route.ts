import { NextResponse } from 'next/server';
import { ok, parseBody, requireUser } from '@/lib/api';
import { resetPasswordSchema } from '@/lib/validation/auth';
import { authError } from '../_lib/helpers';

/**
 * POST /api/auth/reset-password  (signed in — including the short "recovery" session created by
 * the emailed reset link via /auth/callback). Also used by Settings → Security to change password.
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(resetPasswordSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;

  const { error } = await auth.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === 'same_password') {
      return authError(error, 'password: Choose a password you have not used before.');
    }
    if (error.code === 'weak_password') return authError(error, 'password: Choose a stronger password.');
    return authError(error, 'We could not update your password. Please try again.');
  }
  return ok({});
}

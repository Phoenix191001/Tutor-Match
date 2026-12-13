import { fail, ok, parseBody } from '@/lib/api';
import { createClient } from '@/lib/supabase/server';
import { forgotPasswordSchema } from '@/lib/validation/auth';
import { siteUrl } from '../_lib/helpers';

/**
 * POST /api/auth/forgot-password  (public)
 * Sends a reset link if the account exists. Always answers {} so nobody can find out which
 * emails are registered (no account enumeration). Only a rate limit is reported.
 */
export async function POST(req: Request) {
  const parsed = parseBody(forgotPasswordSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;

  const { error } = await createClient().auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl(req)}/auth/callback?next=/reset-password`,
  });
  if (error && error.status === 429) {
    return fail('validation', 'Too many attempts, wait a minute and try again.', 429);
  }
  if (error) console.error('[auth] reset email failed', error.code);
  return ok({});
}

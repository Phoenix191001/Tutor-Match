import { fail } from '@/lib/api';

/** Absolute origin used in auth emails (confirm / reset links). Falls back to the request origin. */
export function siteUrl(req: Request): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '');
  return fromEnv || new URL(req.url).origin;
}

/**
 * Maps a Supabase Auth error to a safe response. Never echoes Supabase's raw text for login,
 * so the message cannot reveal whether an account exists.
 */
export function authError(
  error: { status?: number; code?: string; message?: string },
  fallback: string,
  status = 400,
) {
  if (error.status === 429 || error.code === 'over_request_rate_limit' || error.code === 'over_email_send_rate_limit') {
    return fail('validation', 'Too many attempts, wait a minute and try again.', 429);
  }
  return fail('validation', fallback, status);
}

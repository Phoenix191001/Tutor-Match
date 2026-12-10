import { NextResponse } from 'next/server';
import { homeForRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { UserRole } from '@/lib/types';
import { safeNextPath } from '@/lib/validation/auth';

/**
 * GET /auth/callback?code=…&next=…
 * Landing URL for Supabase email links (confirm sign-up, reset password). Exchanges the one-time
 * code for a session cookie, then sends the user to `next` (if it is a safe relative path) or to
 * their role home. A bad or expired link goes to /login with a friendly error.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const next = safeNextPath(url.searchParams.get('next'));

  if (code) {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      let target = next;
      if (!target) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
        target = homeForRole((profile?.role ?? 'student') as UserRole);
      }
      return NextResponse.redirect(new URL(target, url.origin));
    }
  }
  return NextResponse.redirect(new URL('/login?error=link', url.origin));
}

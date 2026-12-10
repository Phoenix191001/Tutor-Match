import { fail, ok, parseBody } from '@/lib/api';
import { createClient } from '@/lib/supabase/server';
import { registerSchema } from '@/lib/validation/auth';
import { authError, siteUrl } from '../_lib/helpers';

/**
 * POST /api/auth/register  (public)
 * Creates the Supabase Auth user. The database trigger `handle_new_user` then creates the
 * `profiles` row (and, for tutors, `tutor_profiles` + `verifications`). The role comes from the
 * validated body, so 'admin' can never be requested here (and the trigger downgrades it anyway).
 */
export async function POST(req: Request) {
  const parsed = parseBody(registerSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { email, password, fullName, role, country, city } = parsed.data;

  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, role, country: country ?? null, city: city ?? null },
      emailRedirectTo: `${siteUrl(req)}/auth/callback`,
    },
  });

  if (error) {
    if (error.code === 'user_already_exists' || /already registered/i.test(error.message)) {
      return fail('conflict', 'An account with this email already exists. Try logging in instead.', 409);
    }
    if (error.code === 'weak_password') {
      return fail('validation', 'password: Choose a stronger password.', 400);
    }
    return authError(error, 'We could not create your account. Please check your details and try again.');
  }

  const redirectTo = role === 'tutor' ? '/tutor' : '/tutors';
  // With email confirmation off, Supabase signs the user in immediately (session present).
  if (data.session) return ok({ needsEmailConfirmation: false, redirectTo }, 201);
  return ok({ needsEmailConfirmation: true, redirectTo }, 201);
}

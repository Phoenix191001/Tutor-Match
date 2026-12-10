import { z } from 'zod';

/** Zod schemas shared by the auth forms (client) and the /api/auth/* + /api/me routes (server). */

export const SIGNUP_ROLES = ['student', 'parent', 'tutor'] as const;
export type SignupRole = (typeof SIGNUP_ROLES)[number];

const email = z.string().trim().toLowerCase().email('Enter a valid email address.').max(254);

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.');

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const registerSchema = z.object({
  email,
  password: passwordSchema,
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80, 'Use at most 80 characters.'),
  // 'admin' is deliberately not accepted: admins are promoted manually in the database.
  role: z.enum(SIGNUP_ROLES, { errorMap: () => ({ message: 'Choose Student, Parent or Tutor.' }) }),
  country: optionalText(60),
  city: optionalText(60),
});
export type RegisterInput = z.infer<typeof registerSchema>;

/** The register form also needs the terms checkbox; the API does not. */
export const registerFormSchema = registerSchema.extend({
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the terms to continue.' }) }),
});
export type RegisterFormInput = z.input<typeof registerFormSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.').max(72),
  next: z.string().max(500).optional(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({ password: passwordSchema });

export const resetPasswordFormSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match.' });
export type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;

export const updateMeSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name.').max(80).optional(),
    country: z.string().trim().max(60).nullable().optional(),
    city: z.string().trim().max(60).nullable().optional(),
    avatarUrl: z.string().url().max(500).nullable().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Nothing to update.');
export type UpdateMeInput = z.infer<typeof updateMeSchema>;

export const profileFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80, 'Use at most 80 characters.'),
  country: z.string().trim().max(60),
  city: z.string().trim().max(60, 'Use at most 60 characters.'),
});
export type ProfileFormInput = z.infer<typeof profileFormSchema>;

/**
 * Only allow redirects to a path on this site: must start with a single "/" (never "//" or "/\",
 * which browsers treat as another host). Anything else falls back to null.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || typeof next !== 'string') return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  return next;
}

/** 0–4 strength score for the live meter. Length ≥ 8 is required; the rest are bonus points. */
export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!pw) return { score: 0, label: '' };
  if (pw.length < 8) return { score: 1, label: 'Too short' };
  let bonus = 0;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) bonus++;
  if (/\d/.test(pw)) bonus++;
  if (/[^A-Za-z0-9]/.test(pw)) bonus++;
  if (pw.length >= 12) bonus++;
  if (bonus <= 1) return { score: 2, label: 'Okay' };
  if (bonus <= 2) return { score: 3, label: 'Good' };
  return { score: 4, label: 'Strong' };
}

'use client';

import * as React from 'react';
import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, MailCheck } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input, Select } from '@/components/ui/Input';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PrivacyModal } from '@/components/auth/PrivacyModal';
import { RoleCards } from '@/components/auth/RoleCards';
import { applyServerError } from '@/components/auth/applyServerError';
import { COUNTRIES } from '@/lib/constants';
import { api } from '@/lib/fetcher';
import { createClient } from '@/lib/supabase/client';
import { registerFormSchema, SIGNUP_ROLES, type SignupRole } from '@/lib/validation/auth';

type Values = {
  role: SignupRole;
  fullName: string;
  email: string;
  password: string;
  country: string;
  city: string;
  acceptTerms: boolean;
};
const FIELDS = ['role', 'fullName', 'email', 'password', 'country', 'city', 'acceptTerms'] as const;

const ROLE_COPY: Record<SignupRole, string> = {
  student: 'Student account',
  parent: 'Parent account',
  tutor: 'Tutor account',
};

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const preset = params.get('role');
  const initialRole = (SIGNUP_ROLES as readonly string[]).includes(preset ?? '') ? (preset as SignupRole) : undefined;

  const [step, setStep] = React.useState<1 | 2>(1);
  const [privacyOpen, setPrivacyOpen] = React.useState(false);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const [resending, setResending] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(registerFormSchema) as unknown as Resolver<Values>,
    mode: 'onTouched',
    defaultValues: { role: initialRole, fullName: '', email: '', password: '', country: 'Pakistan', city: '', acceptTerms: false },
  });
  const role = watch('role');

  React.useEffect(() => {
    if (step === 2) setFocus('fullName');
  }, [step, setFocus]);

  async function onSubmit(values: Values) {
    try {
      const res = await api<{ needsEmailConfirmation: boolean; redirectTo: string }>('/api/auth/register', {
        json: {
          role: values.role,
          fullName: values.fullName,
          email: values.email,
          password: values.password,
          country: values.country,
          city: values.city,
        },
      });
      if (res.needsEmailConfirmation) {
        setSentTo(values.email.trim().toLowerCase());
        return;
      }
      toast.success('Welcome to TutorMatch');
      router.replace(res.redirectTo);
      router.refresh();
    } catch (err) {
      const msg = applyServerError(err, setError, FIELDS);
      if (/already exists/i.test(msg)) setError('email', { type: 'server', message: msg });
    }
  }

  async function resend() {
    if (!sentTo) return;
    setResending(true);
    const { error } = await createClient().auth.resend({ type: 'signup', email: sentTo });
    setResending(false);
    if (error) toast.error(error.status === 429 ? 'Too many attempts, wait a minute.' : 'Could not resend. Try again soon.');
    else toast.success('Sent again. Check your inbox.');
  }

  if (sentTo) {
    return (
      <div className="space-y-5 text-center" role="status">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="font-display text-3xl text-ink">Check your email</h1>
        <p className="text-muted">
          We sent a confirmation link to <span className="font-medium text-ink">{sentTo}</span>. Open it to finish
          creating your account.
        </p>
        <Button variant="secondary" onClick={resend} loading={resending} className="w-full">
          Resend the email
        </Button>
        <p className="text-sm text-muted">
          Already confirmed?{' '}
          <Link href="/login" className="text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    );
  }

  const slide = reduce
    ? {}
    : { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22, ease: 'easeOut' } };

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-primary" aria-live="polite">
        Step {step} of 2
      </p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.div key="step1" {...slide} className="space-y-6">
              <div>
                <h1 className="font-display text-3xl text-ink">I am a…</h1>
                <p className="mt-1 text-muted">Choose the account that fits you. You can’t change this later.</p>
              </div>
              <RoleCards value={role} onChange={(r) => setValue('role', r, { shouldValidate: true })} />
              {errors.role && (
                <p role="alert" className="text-sm text-danger">
                  {errors.role.message}
                </p>
              )}
              <Button
                type="button"
                size="lg"
                className="w-full"
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}
                onClick={() => (role ? setStep(2) : setError('role', { message: 'Choose Student, Parent or Tutor.' }))}
              >
                Continue
              </Button>
            </motion.div>
          ) : (
            <motion.div key="step2" {...slide} className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="font-display text-3xl text-ink">Your details</h1>
                  <p className="mt-1 text-sm text-muted">{role ? ROLE_COPY[role] : ''}</p>
                </div>
                <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden />} onClick={() => setStep(1)}>
                  Change
                </Button>
              </div>

              <FormField label="Full name" htmlFor="fullName" error={errors.fullName?.message} required>
                <Input
                  id="fullName"
                  autoComplete="name"
                  placeholder="e.g. Ayesha Khan"
                  invalid={!!errors.fullName}
                  aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                  {...register('fullName')}
                />
              </FormField>
              <FormField label="Email" htmlFor="email" error={errors.email?.message} required>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  {...register('email')}
                />
              </FormField>
              <FormField label="Password" htmlFor="password" error={errors.password?.message} required>
                <PasswordInput
                  id="password"
                  autoComplete="new-password"
                  showStrength
                  invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
                />
              </FormField>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Country" htmlFor="country" error={errors.country?.message}>
                  <Select
                    id="country"
                    autoComplete="country-name"
                    aria-describedby={errors.country ? 'country-error' : undefined}
                    {...register('country')}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="City" htmlFor="city" error={errors.city?.message} hint="Only your city is ever shown.">
                  <Input
                    id="city"
                    autoComplete="address-level2"
                    placeholder="e.g. Lahore"
                    invalid={!!errors.city}
                    aria-describedby={errors.city ? 'city-error' : 'city-hint'}
                    {...register('city')}
                  />
                </FormField>
              </div>
              <div className="space-y-1.5">
                <Checkbox
                  id="acceptTerms"
                  aria-invalid={!!errors.acceptTerms || undefined}
                  {...register('acceptTerms')}
                  label={
                    <>
                      I agree to the{' '}
                      <button type="button" onClick={() => setPrivacyOpen(true)} className="text-primary underline underline-offset-4">
                        terms and privacy notice
                      </button>
                      .
                    </>
                  }
                />
                {errors.acceptTerms && (
                  <p role="alert" className="text-xs text-danger">
                    {errors.acceptTerms.message}
                  </p>
                )}
              </div>
              <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
                Create account
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href="/login" className="text-primary underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
      <PrivacyModal open={privacyOpen} onOpenChange={setPrivacyOpen} />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}

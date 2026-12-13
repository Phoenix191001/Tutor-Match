'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { applyServerError } from '@/components/auth/applyServerError';
import { api } from '@/lib/fetcher';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/lib/validation/auth';

export default function ForgotPasswordPage() {
  const [sent, setSent] = React.useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ForgotPasswordInput) {
    try {
      await api('/api/auth/forgot-password', { json: values });
      setSent(true);
    } catch (err) {
      applyServerError(err, setError, ['email']);
    }
  }

  if (sent) {
    return (
      <div className="space-y-5 text-center" role="status">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="font-display text-3xl text-ink">Check your inbox</h1>
        {/* Same message whether or not the account exists (no account enumeration). */}
        <p className="text-muted">
          If an account exists for that email, we sent a link to reset your password. It can take a minute to arrive —
          check your spam folder too.
        </p>
        <Button href="/login" variant="secondary" className="w-full">
          Back to log in
        </Button>
      </div>
    );
  }

  return (
    <div>
      <Link href="/login" className="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to log in
      </Link>
      <h1 className="font-display text-3xl text-ink">Forgot your password?</h1>
      <p className="mt-1 text-muted">Enter your email and we’ll send you a link to choose a new one.</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
        <FormField label="Email" htmlFor="email" error={errors.email?.message} required>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            autoFocus
            invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
          />
        </FormField>
        <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
          Send reset link
        </Button>
      </form>
    </div>
  );
}

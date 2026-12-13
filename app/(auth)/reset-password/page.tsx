'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { applyServerError } from '@/components/auth/applyServerError';
import { api, ApiError } from '@/lib/fetcher';
import { resetPasswordFormSchema, type ResetPasswordFormInput } from '@/lib/validation/auth';

/** Reached from the emailed link via /auth/callback?next=/reset-password (a short recovery session). */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [expired, setExpired] = React.useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirm: '' },
  });

  async function onSubmit(values: ResetPasswordFormInput) {
    try {
      await api('/api/auth/reset-password', { json: { password: values.password } });
      toast.success('Password updated. You are signed in.');
      router.replace('/settings');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'unauthenticated') {
        setExpired(true);
        return;
      }
      applyServerError(err, setError, ['password', 'confirm']);
    }
  }

  if (expired) {
    return (
      <div className="space-y-4 text-center" role="alert">
        <h1 className="font-display text-3xl text-ink">This link has expired</h1>
        <p className="text-muted">Reset links work once and only for a short time. Request a new one and try again.</p>
        <Button href="/forgot-password" className="w-full">
          Get a new link
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-ink">Choose a new password</h1>
      <p className="mt-1 text-muted">Use at least 8 characters. A mix of letters, numbers and symbols is stronger.</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
        <FormField label="New password" htmlFor="password" error={errors.password?.message} required>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            showStrength
            autoFocus
            invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
        </FormField>
        <FormField label="Confirm new password" htmlFor="confirm" error={errors.confirm?.message} required>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            invalid={!!errors.confirm}
            aria-describedby={errors.confirm ? 'confirm-error' : undefined}
            {...register('confirm')}
          />
        </FormField>
        <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
          Save new password
        </Button>
      </form>
    </div>
  );
}

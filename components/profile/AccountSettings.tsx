'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input, Select } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TabPanel, Tabs } from '@/components/ui/Tabs';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { applyServerError } from '@/components/auth/applyServerError';
import { COUNTRIES, MAX_AVATAR_MB } from '@/lib/constants';
import { api } from '@/lib/fetcher';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/types';
import {
  profileFormSchema,
  resetPasswordFormSchema,
  type ProfileFormInput,
  type ResetPasswordFormInput,
} from '@/lib/validation/auth';

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Center-crops and resizes an image to 512×512 WebP in the browser before upload. */
async function toAvatarWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot process images.');
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 512, 512);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
  if (!blob) throw new Error('Could not process that image. Try a JPG or PNG.');
  return blob;
}

function AvatarUploader({ profile }: { profile: Profile }) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [url, setUrl] = React.useState(profile.avatar_url);
  const [busy, setBusy] = React.useState(false);

  async function save(avatarUrl: string | null) {
    await api('/api/me', { method: 'PATCH', json: { avatarUrl } });
    setUrl(avatarUrl);
    router.refresh(); // navbar avatar updates
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) return toast.error('Choose a JPG, PNG or WebP image.');
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) return toast.error(`Choose an image under ${MAX_AVATAR_MB} MB.`);
    setBusy(true);
    try {
      const blob = await toAvatarWebp(file);
      const supabase = createClient();
      const path = `${profile.id}/avatar.webp`;
      const { error } = await supabase.storage
        .from('avatars')
        .upload(path, blob, { upsert: true, contentType: 'image/webp', cacheControl: '3600' });
      if (error) throw new Error('Upload failed. Please try again.');
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      await save(`${data.publicUrl}?v=${Date.now()}`); // cache-bust the replaced file
      toast.success('Photo updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await save(null);
      toast.success('Photo removed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove the photo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <Avatar src={url} name={profile.full_name || 'You'} size="xl" />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" loading={busy} leftIcon={<Camera className="h-4 w-4" aria-hidden />} onClick={() => inputRef.current?.click()}>
            {url ? 'Change photo' : 'Upload photo'}
          </Button>
          {url && (
            <Button variant="ghost" size="sm" disabled={busy} leftIcon={<Trash2 className="h-4 w-4" aria-hidden />} onClick={remove}>
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted">JPG, PNG or WebP, up to {MAX_AVATAR_MB} MB. We crop it to a square.</p>
        <input ref={inputRef} type="file" accept={AVATAR_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden onChange={onFile} />
      </div>
    </div>
  );
}

function ProfileTab({ profile }: { profile: Profile }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormInput>({
    resolver: zodResolver(profileFormSchema),
    mode: 'onTouched',
    defaultValues: { fullName: profile.full_name, country: profile.country ?? '', city: profile.city ?? '' },
  });

  async function onSubmit(values: ProfileFormInput) {
    try {
      const res = await api<{ profile: Profile }>('/api/me', { method: 'PATCH', json: values });
      reset({ fullName: res.profile.full_name, country: res.profile.country ?? '', city: res.profile.city ?? '' });
      toast.success('Profile saved');
      router.refresh();
    } catch (err) {
      applyServerError(err, setError, ['fullName', 'country', 'city']);
    }
  }

  return (
    <Card>
      <CardBody className="space-y-8">
        <AvatarUploader profile={profile} />
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <FormField label="Full name" htmlFor="fullName" error={errors.fullName?.message} required>
            <Input id="fullName" autoComplete="name" invalid={!!errors.fullName} {...register('fullName')} />
          </FormField>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Country" htmlFor="country" error={errors.country?.message}>
              <Select id="country" autoComplete="country-name" {...register('country')}>
                <option value="">Prefer not to say</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="City" htmlFor="city" error={errors.city?.message} hint="Only your city is ever shown.">
              <Input id="city" autoComplete="address-level2" invalid={!!errors.city} {...register('city')} />
            </FormField>
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Save profile
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function SecurityTab({ email }: { email: string }) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirm: '' },
  });

  async function onSubmit(values: ResetPasswordFormInput) {
    try {
      await api('/api/auth/reset-password', { json: { password: values.password } });
      reset();
      toast.success('Password changed');
    } catch (err) {
      applyServerError(err, setError, ['password', 'confirm']);
    }
  }

  return (
    <Card>
      <CardBody>
        <p className="mb-6 text-sm text-muted">
          Signed in as <span className="font-medium text-ink">{email}</span>
        </p>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-md space-y-5">
          <FormField label="New password" htmlFor="new-password" error={errors.password?.message} required>
            <PasswordInput id="new-password" autoComplete="new-password" showStrength invalid={!!errors.password} {...register('password')} />
          </FormField>
          <FormField label="Confirm new password" htmlFor="confirm-password" error={errors.confirm?.message} required>
            <PasswordInput id="confirm-password" autoComplete="new-password" invalid={!!errors.confirm} {...register('confirm')} />
          </FormField>
          <Button type="submit" loading={isSubmitting}>
            Change password
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function AppearanceTab() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return (
    <Card>
      <CardBody className="space-y-3">
        <p className="text-sm font-medium text-ink">Theme</p>
        <p className="text-sm text-muted">“System” follows your device setting.</p>
        {mounted && (
          <SegmentedControl
            value={(theme as 'light' | 'dark' | 'system') ?? 'system'}
            onChange={setTheme}
            options={[
              { value: 'light', label: 'Light', icon: <Sun className="h-4 w-4" aria-hidden /> },
              { value: 'dark', label: 'Dark', icon: <Moon className="h-4 w-4" aria-hidden /> },
              { value: 'system', label: 'System', icon: <Monitor className="h-4 w-4" aria-hidden /> },
            ]}
          />
        )}
      </CardBody>
    </Card>
  );
}

/** /settings — Profile, Security and Appearance tabs for every signed-in role. */
export function AccountSettings({ profile, email }: { profile: Profile; email: string }) {
  const [tab, setTab] = React.useState('profile');
  return (
    <Tabs
      value={tab}
      onChange={setTab}
      tabs={[
        { value: 'profile', label: 'Profile' },
        { value: 'security', label: 'Security' },
        { value: 'appearance', label: 'Appearance' },
      ]}
    >
      <TabPanel value="profile">
        <ProfileTab profile={profile} />
      </TabPanel>
      <TabPanel value="security">
        <SecurityTab email={email} />
      </TabPanel>
      <TabPanel value="appearance">
        <AppearanceTab />
      </TabPanel>
    </Tabs>
  );
}

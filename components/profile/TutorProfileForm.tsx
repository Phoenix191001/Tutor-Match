'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Info, Lightbulb, Minus, Monitor, MapPin, Plus, Users } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FormField } from '@/components/ui/FormField';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Switch } from '@/components/ui/Switch';
import { applyServerError } from '@/components/auth/applyServerError';
import { AvatarDropzone } from './AvatarDropzone';
import { ProfilePreviewCard } from './ProfilePreviewCard';
import { SubjectPicker } from './SubjectPicker';
import { COUNTRIES, CURRENCIES, LEVELS, TIMEZONES } from '@/lib/constants';
import { api } from '@/lib/fetcher';
import type { EducationLevel, Subject, TeachingMode, TutorProfile, VerificationStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { computeCompleteness, MAX_SUBJECTS, MIN_BIO, tutorProfileSchema, type Completeness } from '@/lib/validation/profile';

type Values = {
  fullName: string;
  avatarUrl: string | null;
  headline: string;
  bio: string;
  experienceYears: number;
  hourlyFee: number;
  currency: (typeof CURRENCIES)[number];
  levels: EducationLevel[];
  teachingMode: TeachingMode;
  country: string;
  city: string;
  serviceArea: string;
  timezone: (typeof TIMEZONES)[number];
  subjectIds: number[];
  isPublished: boolean;
};
const FIELDS = ['fullName', 'avatarUrl', 'headline', 'bio', 'experienceYears', 'hourlyFee', 'currency', 'levels', 'teachingMode', 'country', 'city', 'serviceArea', 'timezone', 'subjectIds', 'isPublished'] as const;

function toValues(tp: TutorProfile, subjectIds: number[], fullName: string, avatarUrl: string | null): Values {
  return {
    fullName,
    avatarUrl,
    headline: tp.headline,
    bio: tp.bio,
    experienceYears: tp.experience_years,
    hourlyFee: Number(tp.hourly_fee),
    currency: (CURRENCIES as readonly string[]).includes(tp.currency) ? (tp.currency as Values['currency']) : 'PKR',
    levels: tp.levels,
    teachingMode: tp.teaching_mode,
    country: tp.country ?? '',
    city: tp.city ?? '',
    serviceArea: tp.service_area ?? '',
    timezone: (TIMEZONES as readonly string[]).includes(tp.timezone) ? (tp.timezone as Values['timezone']) : 'Asia/Karachi',
    subjectIds,
    isPublished: tp.is_published,
  };
}

const MODES: { value: TeachingMode; label: string; icon: React.ReactNode }[] = [
  { value: 'online', label: 'Online', icon: <Monitor className="h-4 w-4" aria-hidden /> },
  { value: 'in_person', label: 'In person', icon: <Users className="h-4 w-4" aria-hidden /> },
  { value: 'both', label: 'Both', icon: <MapPin className="h-4 w-4" aria-hidden /> },
];

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardBody className="space-y-5 sm:p-7">
        <div>
          <h2 className="font-sans text-xl font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        {children}
      </CardBody>
    </Card>
  );
}

/** /tutor/profile — four sections, live preview, live completeness and a sticky save bar. */
export function TutorProfileForm({
  userId,
  initial,
  subjects,
  slotsCount,
  status,
}: {
  userId: string;
  initial: { tutorProfile: TutorProfile; subjectIds: number[]; fullName: string; avatarUrl: string | null };
  subjects: Subject[];
  slotsCount: number;
  status: VerificationStatus;
}) {
  const router = useRouter();
  const defaults = React.useMemo(
    () => toValues(initial.tutorProfile, initial.subjectIds, initial.fullName, initial.avatarUrl),
    [initial],
  );
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(tutorProfileSchema) as unknown as Resolver<Values>,
    mode: 'onTouched',
    defaultValues: defaults,
  });

  // A brand-new profile takes the browser's timezone when it is one we support.
  React.useEffect(() => {
    const neverSaved = initial.tutorProfile.created_at === initial.tutorProfile.updated_at;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (neverSaved && (TIMEZONES as readonly string[]).includes(tz) && tz !== defaults.timezone) {
      // Not marked dirty: it is a suggestion that is saved with the tutor's first real save.
      setValue('timezone', tz as Values['timezone']);
    }
  }, [initial, defaults.timezone, setValue]);

  const v = watch();
  const completeness: Completeness = computeCompleteness(
    {
      headline: v.headline,
      bio: v.bio,
      hourly_fee: Number(v.hourlyFee) || 0,
      levels: v.levels,
      country: v.country || null,
      city: v.city || null,
    },
    v.subjectIds,
    !!v.avatarUrl,
    slotsCount,
  );
  const canPublish = completeness.percent === 100;
  // Turning visibility ON needs 100%; turning it OFF is always allowed. A profile that is already
  // live stays live while it is edited (with a warning) instead of being hidden silently.
  const switchDisabled = !canPublish && !v.isPublished;

  async function onSubmit(values: Values) {
    try {
      const res = await api<{ tutorProfile: TutorProfile; subjectIds: number[] }>('/api/tutor/profile', {
        method: 'PUT',
        json: {
          ...values,
          country: values.country || null,
          city: values.city || null,
          serviceArea: values.serviceArea || null,
        },
      });
      reset(toValues(res.tutorProfile, res.subjectIds, values.fullName, values.avatarUrl));
      toast.success(res.tutorProfile.is_published ? 'Profile saved — you are visible in search' : 'Profile saved');
      router.refresh();
    } catch (err) {
      applyServerError(err, setError, FIELDS);
    }
  }

  const subjectNames = v.subjectIds.map((id) => subjects.find((s) => s.id === id)?.name).filter(Boolean) as string[];
  const inPerson = v.teachingMode !== 'online';

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="pb-28">
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Section title="Photo & basics" description="A clear, friendly photo and a one-line headline help students choose you.">
            <AvatarDropzone
              userId={userId}
              name={v.fullName}
              value={v.avatarUrl}
              onChange={(url) => setValue('avatarUrl', url, { shouldDirty: true })}
            />
            <FormField label="Full name" htmlFor="fullName" error={errors.fullName?.message} required>
              <Input
                id="fullName"
                autoComplete="name"
                invalid={!!errors.fullName}
                aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                {...register('fullName')}
              />
            </FormField>
            <FormField label="Headline" htmlFor="headline" error={errors.headline?.message} hint={`${v.headline.length}/120`}>
              <Input
                id="headline"
                maxLength={120}
                placeholder="Cambridge-trained Maths tutor · 6 yrs"
                invalid={!!errors.headline}
                aria-describedby={errors.headline ? 'headline-error' : 'headline-hint'}
                {...register('headline')}
              />
            </FormField>
            <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
              <FormField
                label="About you"
                htmlFor="bio"
                error={errors.bio?.message}
                hint={`${v.bio.length}/2000 · at least ${MIN_BIO} characters`}
              >
                <Textarea
                  id="bio"
                  rows={7}
                  maxLength={2000}
                  placeholder="How you teach, who you help and what results students can expect."
                  invalid={!!errors.bio}
                  aria-describedby={errors.bio ? 'bio-error' : 'bio-hint'}
                  {...register('bio')}
                />
              </FormField>
              <aside className="rounded-xl bg-surface-2 p-4 text-sm text-muted">
                <p className="mb-2 flex items-center gap-1.5 font-medium text-ink">
                  <Lightbulb className="h-4 w-4 text-accent" aria-hidden /> Tips
                </p>
                <ul className="list-disc space-y-1 pl-4">
                  <li>Say who you teach best (levels, boards).</li>
                  <li>Describe a typical lesson.</li>
                  <li>Mention results, not just years.</li>
                  <li>Never share phone numbers or your home address.</li>
                </ul>
              </aside>
            </div>
          </Section>

          <Section title="Teaching" description="What and whom you teach.">
            <FormField label={`Subjects (up to ${MAX_SUBJECTS})`} htmlFor="subjects" error={errors.subjectIds?.message}>
              <SubjectPicker
                subjects={subjects}
                value={v.subjectIds}
                max={MAX_SUBJECTS}
                invalid={!!errors.subjectIds}
                describedBy={errors.subjectIds ? 'subjects-error' : undefined}
                onChange={(ids) => setValue('subjectIds', ids, { shouldDirty: true, shouldValidate: true })}
              />
            </FormField>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-ink">Levels</legend>
              <div className="flex flex-wrap gap-2">
                {LEVELS.map((l) => {
                  const on = v.levels.includes(l.value);
                  return (
                    <Chip
                      key={l.value}
                      selected={on}
                      onClick={() =>
                        setValue('levels', on ? v.levels.filter((x) => x !== l.value) : [...v.levels, l.value], { shouldDirty: true })
                      }
                    >
                      {l.label}
                    </Chip>
                  );
                })}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Years of experience" htmlFor="experienceYears" error={errors.experienceYears?.message}>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    aria-label="One year less"
                    className="h-12 w-12 px-0"
                    onClick={() => setValue('experienceYears', Math.max(0, Number(v.experienceYears) - 1), { shouldDirty: true })}
                  >
                    <Minus className="h-4 w-4" aria-hidden />
                  </Button>
                  <Input
                    id="experienceYears"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={60}
                    className="text-center"
                    invalid={!!errors.experienceYears}
                    aria-describedby={errors.experienceYears ? 'experienceYears-error' : undefined}
                    {...register('experienceYears', { valueAsNumber: true })}
                  />
                  <Button
                    variant="secondary"
                    aria-label="One year more"
                    className="h-12 w-12 px-0"
                    onClick={() => setValue('experienceYears', Math.min(60, Number(v.experienceYears) + 1), { shouldDirty: true })}
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </FormField>
              <div className="space-y-1.5">
                <span id="mode-label" className="block text-sm font-medium text-ink">
                  Teaching mode
                </span>
                <div aria-labelledby="mode-label">
                  <SegmentedControl
                    options={MODES}
                    value={v.teachingMode}
                    onChange={(m) => setValue('teachingMode', m, { shouldDirty: true })}
                  />
                </div>
              </div>
            </div>
          </Section>

          <Section title="Rates & location" description="Students see your city or service area — never your home address.">
            <div className="grid gap-5 sm:grid-cols-[1fr_140px]">
              <FormField label="Hourly fee" htmlFor="hourlyFee" error={errors.hourlyFee?.message}>
                <Input
                  id="hourlyFee"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  invalid={!!errors.hourlyFee}
                  aria-describedby={errors.hourlyFee ? 'hourlyFee-error' : undefined}
                  {...register('hourlyFee', { valueAsNumber: true })}
                />
              </FormField>
              <FormField label="Currency" htmlFor="currency">
                <Select id="currency" {...register('currency')}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Country" htmlFor="country" error={errors.country?.message}>
                <Select
                  id="country"
                  autoComplete="country-name"
                  aria-describedby={errors.country ? 'country-error' : undefined}
                  {...register('country')}
                >
                  <option value="">Choose a country</option>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="City" htmlFor="city" error={errors.city?.message}>
                <Input
                  id="city"
                  autoComplete="address-level2"
                  placeholder="e.g. Lahore"
                  invalid={!!errors.city}
                  aria-describedby={errors.city ? 'city-error' : undefined}
                  {...register('city')}
                />
              </FormField>
            </div>
            {inPerson && (
              <FormField
                label="Service area"
                htmlFor="serviceArea"
                error={errors.serviceArea?.message}
                hint="Area, not your home address — e.g. 'Gulberg, Lahore'"
              >
                <Input
                  id="serviceArea"
                  maxLength={120}
                  invalid={!!errors.serviceArea}
                  aria-describedby={errors.serviceArea ? 'serviceArea-error' : 'serviceArea-hint'}
                  {...register('serviceArea')}
                />
              </FormField>
            )}
            <FormField label="Timezone" htmlFor="timezone" hint="Your availability is shown in this timezone.">
              <Select id="timezone" aria-describedby="timezone-hint" {...register('timezone')}>
                {TIMEZONES.map((t) => (
                  <option key={t} value={t}>
                    {t.replace('_', ' ')}
                  </option>
                ))}
              </Select>
            </FormField>
          </Section>

          <Section title="Visibility" description="Only complete profiles can appear in search.">
            <div className="flex items-start justify-between gap-4">
              <div>
                <label htmlFor="isPublished" className="font-medium text-ink">
                  Show my profile in search
                </label>
                <p className="mt-1 text-sm text-muted">
                  {canPublish
                    ? 'Students can find and book you when this is on.'
                    : v.isPublished
                      ? `You are visible, but your profile is ${completeness.percent}% complete. Still to do: ${completeness.missing.join(', ').toLowerCase()}.`
                      : `Your profile is ${completeness.percent}% complete. Still to do: ${completeness.missing.join(', ').toLowerCase()}.`}
                </p>
                {errors.isPublished?.message && (
                  <p role="alert" className="mt-1 text-xs text-danger">
                    {errors.isPublished.message}
                  </p>
                )}
              </div>
              <Switch
                id="isPublished"
                checked={v.isPublished}
                disabled={switchDisabled}
                onCheckedChange={(on) => setValue('isPublished', on, { shouldDirty: true })}
              />
            </div>
          </Section>
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <ProfilePreviewCard
              name={v.fullName}
              avatarUrl={v.avatarUrl}
              headline={v.headline}
              hourlyFee={Number(v.hourlyFee) || 0}
              currency={v.currency}
              city={v.city || null}
              country={v.country || null}
              serviceArea={v.serviceArea || null}
              teachingMode={v.teachingMode}
              subjects={subjectNames}
              levels={v.levels}
              status={status}
            />
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted">
                <span>Listing complete</span>
                <span className="font-medium text-ink">{completeness.percent}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${completeness.percent}%` }}
                />
              </div>
            </div>
            <div className="flex gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-sm font-semibold text-ink">Be specific about what you teach</p>
                <p className="mt-1 text-xs text-muted">
                  Subjects like O Level Maths or IELTS Preparation help students find you in search.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        className={cn(
          'fixed inset-x-0 bottom-16 z-30 border-t border-line bg-surface/95 backdrop-blur transition-transform duration-200 md:bottom-0',
          isDirty ? 'translate-y-0' : 'pointer-events-none translate-y-[200%]',
        )}
        aria-hidden={!isDirty}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="text-sm font-medium text-ink" role="status">
            Unsaved changes
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" disabled={isSubmitting} tabIndex={isDirty ? 0 : -1} onClick={() => reset()}>
              Discard
            </Button>
            <Button type="submit" loading={isSubmitting} tabIndex={isDirty ? 0 : -1}>
              Save profile
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

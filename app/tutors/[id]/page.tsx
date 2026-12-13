import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EyeOff, GraduationCap, MapPin, Monitor, Users } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { StarRating } from '@/components/ui/StarRating';
import { VerifiedBadge } from '@/components/profile/VerifiedBadge';
import { MobileBookingBar } from '@/components/profile/MobileBookingBar';
import { ReadMore } from '@/components/profile/ReadMore';
import { WeeklyAvailability } from '@/components/availability/WeeklyAvailability';
import BookingPanel from '@/components/booking/BookingPanel';
import FavoriteButton from '@/components/search/FavoriteButton';
import ReviewsSection from '@/components/reviews/ReviewsSection';
import { getCurrentUser } from '@/lib/auth';
import { formatMoney, levelLabel, modeLabel } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import type { AvailabilitySlot, TutorDirectoryRow, TutorProfile, VerificationStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Published tutors come from the public `tutor_directory` view. An unpublished profile is only
 * shown to its owner or an admin (RLS lets only them read it), with `unpublished: true`.
 */
const getTutor = cache(
  async (id: string): Promise<{ tutor: TutorDirectoryRow; unpublished: boolean; slots: AvailabilitySlot[] } | null> => {
    if (!UUID.test(id)) return null;
    const supabase = createClient();
    const [dir, slotsRes] = await Promise.all([
      supabase.from('tutor_directory').select('*').eq('tutor_id', id).maybeSingle(),
      supabase.from('availability_slots').select('*').eq('tutor_id', id),
    ]);
    const slots = (slotsRes.data ?? []) as AvailabilitySlot[];
    if (dir.data) return { tutor: dir.data as TutorDirectoryRow, unpublished: false, slots };

    const current = await getCurrentUser();
    if (!current || (current.user.id !== id && current.profile.role !== 'admin')) return null;

    const [tp, prof, ver, subs, revs] = await Promise.all([
      supabase.from('tutor_profiles').select('*').eq('tutor_id', id).maybeSingle(),
      supabase.from('profiles').select('full_name, avatar_url').eq('id', id).maybeSingle(),
      supabase.from('verifications').select('status').eq('tutor_id', id).maybeSingle(),
      supabase.from('tutor_subjects').select('subject_id, subjects(name)').eq('tutor_id', id),
      supabase.from('public_reviews').select('rating').eq('tutor_id', id),
    ]);
    if (!tp.data || !prof.data) return null;
    const t = tp.data as TutorProfile;
    const subjects = ((subs.data ?? []) as unknown as { subject_id: number; subjects: { name: string } | null }[])
      .map((r) => ({ id: r.subject_id, name: r.subjects?.name ?? '' }))
      .filter((s) => s.name)
      .sort((a, b) => a.name.localeCompare(b.name));
    const ratings = (revs.data ?? []).map((r) => r.rating as number);
    return {
      unpublished: true,
      slots,
      tutor: {
        tutor_id: t.tutor_id,
        full_name: prof.data.full_name as string,
        avatar_url: prof.data.avatar_url as string | null,
        headline: t.headline,
        bio: t.bio,
        experience_years: t.experience_years,
        hourly_fee: Number(t.hourly_fee),
        currency: t.currency,
        levels: t.levels,
        teaching_mode: t.teaching_mode,
        country: t.country,
        city: t.city,
        service_area: t.service_area,
        timezone: t.timezone,
        created_at: t.created_at,
        verification_status: (ver.data?.status ?? 'unsubmitted') as VerificationStatus,
        rating_avg: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 100) / 100 : 0,
        rating_count: ratings.length,
        subjects: subjects.map((s) => s.name),
        subject_ids: subjects.map((s) => s.id),
      },
    };
  },
);

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const found = await getTutor(params.id);
  // Missing/hidden tutor: show the not-found page. Next 14 marks it noindex; because loading.tsx
  // streams the page early, the HTTP status itself stays 200 (known Next 14 behaviour).
  if (!found) notFound();
  if (found.unpublished) return { title: 'Tutor profile', robots: { index: false } };
  const { tutor } = found;
  const subjects = tutor.subjects.slice(0, 3).join(', ');
  const place = tutor.city ? ` in ${tutor.city}` : '';
  const title = `${tutor.full_name} — ${subjects || 'Tutor'}${place}`;
  const description = tutor.headline || `${tutor.full_name} teaches ${subjects}${place} on TutorMatch.`;
  return {
    title,
    description,
    alternates: { canonical: `/tutors/${tutor.tutor_id}` },
    openGraph: {
      title,
      description,
      type: 'profile',
      url: `/tutors/${tutor.tutor_id}`,
      images: tutor.avatar_url ? [{ url: tutor.avatar_url, width: 512, height: 512, alt: tutor.full_name }] : undefined,
    },
  };
}

function ModeIcon({ mode }: { mode: TutorDirectoryRow['teaching_mode'] }) {
  if (mode === 'online') return <Monitor className="h-4 w-4" aria-hidden />;
  if (mode === 'in_person') return <Users className="h-4 w-4" aria-hidden />;
  return <MapPin className="h-4 w-4" aria-hidden />;
}

/** /tutors/[id] — public tutor profile; embeds Mohsin's BookingPanel, FavoriteButton, ReviewsSection. */
export default async function TutorPublicPage({ params }: { params: { id: string } }) {
  const found = await getTutor(params.id);
  if (!found) notFound();
  const { tutor, unpublished, slots } = found;
  const fee = formatMoney(tutor.hourly_fee, tutor.currency);
  const place =
    tutor.teaching_mode !== 'online' && tutor.service_area
      ? tutor.service_area
      : [tutor.city, tutor.country].filter(Boolean).join(', ');

  return (
    <>
      {unpublished && (
        <div role="status" className="border-b border-warning/30 bg-warning/10">
          <Container className="flex items-center gap-2 py-3 text-sm text-warning">
            <EyeOff className="h-4 w-4 shrink-0" aria-hidden />
            Not visible to students yet. Complete your profile and turn on “Show my profile in search”.
          </Container>
        </div>
      )}
      <Container className="grid gap-10 py-8 pb-28 sm:py-12 lg:grid-cols-[1fr_380px] lg:pb-12">
        <div className="min-w-0 space-y-10">
          <header className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Avatar src={tutor.avatar_url} name={tutor.full_name} size="xl" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <h1 className="font-display text-3xl text-ink sm:text-4xl">{tutor.full_name}</h1>
                  <VerifiedBadge status={tutor.verification_status} />
                </div>
                <FavoriteButton tutorId={tutor.tutor_id} />
              </div>
              {tutor.headline && <p className="text-lg text-ink/90">{tutor.headline}</p>}
              <div className="flex items-center gap-2 text-sm text-muted">
                <StarRating value={tutor.rating_avg} size={16} showValue={tutor.rating_count > 0} />
                <span>
                  {tutor.rating_count > 0
                    ? `(${tutor.rating_count} review${tutor.rating_count === 1 ? '' : 's'})`
                    : 'No reviews yet'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {place && (
                  <Badge icon={<MapPin className="h-3.5 w-3.5" aria-hidden />}>{place}</Badge>
                )}
                <Badge icon={<ModeIcon mode={tutor.teaching_mode} />}>{modeLabel(tutor.teaching_mode)}</Badge>
                {tutor.experience_years > 0 && (
                  <Badge icon={<GraduationCap className="h-3.5 w-3.5" aria-hidden />}>
                    {tutor.experience_years} yr{tutor.experience_years === 1 ? '' : 's'} experience
                  </Badge>
                )}
              </div>
              <p className="text-ink">
                from <span className="font-display text-2xl">{fee}</span> <span className="text-muted">/ hour</span>
              </p>
            </div>
          </header>

          {tutor.bio && (
            <section aria-labelledby="about-heading" className="space-y-3">
              <h2 id="about-heading" className="font-display text-2xl text-ink">
                About
              </h2>
              <ReadMore text={tutor.bio} />
            </section>
          )}

          <section aria-labelledby="subjects-heading" className="space-y-4">
            <h2 id="subjects-heading" className="font-display text-2xl text-ink">
              Subjects &amp; levels
            </h2>
            <div className="flex flex-wrap gap-2">
              {tutor.subjects.length ? (
                tutor.subjects.map((s) => (
                  <Badge key={s} tone="primary" className="px-3 py-1.5 text-sm">
                    {s}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted">No subjects listed yet.</p>
              )}
            </div>
            {tutor.levels.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tutor.levels.map((l) => (
                  <Badge key={l} className="px-3 py-1.5 text-sm">
                    {levelLabel(l)}
                  </Badge>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="availability-heading" className="space-y-3">
            <h2 id="availability-heading" className="font-display text-2xl text-ink">
              Weekly availability
            </h2>
            <WeeklyAvailability slots={slots} timezone={tutor.timezone} />
          </section>

          <ReviewsSection tutorId={tutor.tutor_id} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BookingPanel tutor={tutor} />
        </aside>
      </Container>
      <MobileBookingBar feeLabel={fee} />
    </>
  );
}

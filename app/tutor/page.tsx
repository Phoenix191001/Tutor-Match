import type { Metadata } from 'next';
import Link from 'next/link';
import { formatInTimeZone } from 'date-fns-tz';
import { ArrowRight, CalendarCheck, CheckCircle2, Circle, Eye, Inbox, Star } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { CompletenessRing } from '@/components/profile/CompletenessRing';
import { VerifiedBadge } from '@/components/profile/VerifiedBadge';
import { loadTutorProfile } from '@/app/api/tutor/profile/_lib/load';
import { requirePageRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { VerificationStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Tutor overview', robots: { index: false } };

const VERIFICATION_TEXT: Record<VerificationStatus, { text: string; cta: string }> = {
  unsubmitted: {
    text: 'Upload your identity, police certificate and a qualification so an admin can review them. Students trust profiles with reviewed documents.',
    cta: 'Upload documents',
  },
  pending: { text: 'An admin is reviewing your documents. You will get a notification when it is done.', cta: 'View documents' },
  verified: { text: 'An admin reviewed your documents. Your profile shows the "Documents reviewed" badge.', cta: 'View documents' },
  rejected: { text: 'Your documents need attention. Read the admin’s note, fix them and submit again.', cta: 'Fix documents' },
};

function greeting(tz: string) {
  const hour = Number(formatInTimeZone(new Date(), tz, 'H'));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** /tutor — greeting, completeness ring + checklist, verification status and quick stats. */
export default async function TutorOverviewPage() {
  const { user, profile } = await requirePageRole(['tutor'], '/tutor');
  const supabase = createClient();
  const nowIso = new Date().toISOString();

  const [bundle, verification, pending, upcoming, reviews] = await Promise.all([
    loadTutorProfile(supabase, user.id, profile.avatar_url).catch(() => null),
    supabase.from('verifications').select('status').eq('tutor_id', user.id).maybeSingle(),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('tutor_id', user.id).eq('status', 'pending'),
    supabase
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .eq('tutor_id', user.id)
      .eq('status', 'accepted')
      .gte('starts_at', nowIso),
    supabase.from('reviews').select('rating').eq('tutor_id', user.id),
  ]);

  if (!bundle) {
    return (
      <Card>
        <CardBody>
          <p className="text-ink">We could not load your profile right now.</p>
          <Button href="/tutor" variant="secondary" className="mt-4">
            Try again
          </Button>
        </CardBody>
      </Card>
    );
  }

  const status = (verification.data?.status ?? 'unsubmitted') as VerificationStatus;
  const ratings = (reviews.data ?? []).map((r) => r.rating as number);
  const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '—';
  const { completeness, tutorProfile } = bundle;
  const firstName = profile.full_name.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted">{greeting(tutorProfile.timezone)},</p>
          <h1 className="font-display text-3xl text-ink sm:text-4xl">{firstName}</h1>
        </div>
        <Button href={`/tutors/${user.id}`} variant="secondary" leftIcon={<Eye className="h-4 w-4" aria-hidden />}>
          Preview public profile
        </Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardBody className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <CompletenessRing percent={completeness.percent} />
            <div className="flex-1 space-y-3">
              <h2 className="font-display text-xl text-ink">
                {completeness.percent === 100
                  ? tutorProfile.is_published
                    ? 'Your profile is live'
                    : 'Ready to publish'
                  : 'Finish your profile'}
              </h2>
              {completeness.items.length === 0 ? (
                <p className="text-sm text-muted">
                  {tutorProfile.is_published
                    ? 'Students can find you in search.'
                    : 'Turn on “Show my profile in search” on the Profile page.'}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {completeness.items.map((item) => (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        className="group flex items-center gap-2 rounded-lg py-1 text-sm text-ink hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                      >
                        <Circle className="h-4 w-4 text-muted" aria-hidden />
                        {item.label}
                        <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {completeness.percent === 100 && (
                <p className="flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden /> All 8 steps done
                </p>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl text-ink">Verification</h2>
              <VerifiedBadge status={status} />
            </div>
            <p className="text-sm text-muted">{VERIFICATION_TEXT[status].text}</p>
            <Button href="/tutor/documents" variant={status === 'unsubmitted' || status === 'rejected' ? 'primary' : 'secondary'} size="sm">
              {VERIFICATION_TEXT[status].cta}
            </Button>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pending requests" value={pending.count ?? 0} icon={<Inbox className="h-5 w-5" aria-hidden />} />
        <StatCard label="Upcoming lessons" value={upcoming.count ?? 0} icon={<CalendarCheck className="h-5 w-5" aria-hidden />} />
        <StatCard
          label="Average rating"
          value={avg}
          trend={`${ratings.length} review${ratings.length === 1 ? '' : 's'}`}
          icon={<Star className="h-5 w-5" aria-hidden />}
        />
      </div>
    </div>
  );
}

import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/Container';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { VerifiedBadge } from '@/components/profile/VerifiedBadge';
import BookingPanel from '@/components/booking/BookingPanel';
import FavoriteButton from '@/components/search/FavoriteButton';
import ReviewsSection from '@/components/reviews/ReviewsSection';
import { createClient } from '@/lib/supabase/server';
import { formatMoney } from '@/lib/format';
import type { TutorDirectoryRow } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * BASIC public profile (owner: Saad). It already embeds the three components Mohsin owns, so
 * Mohsin can test booking/reviews before Task S3 lands. Task S3 replaces this whole file.
 */
export default async function TutorProfilePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data } = await supabase.from('tutor_directory').select('*').eq('tutor_id', params.id).maybeSingle();
  if (!data) notFound();
  const tutor = data as TutorDirectoryRow;
  return (
    <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        <div className="flex items-start gap-5">
          <Avatar name={tutor.full_name} src={tutor.avatar_url} size="xl" />
          <div className="space-y-2">
            <h1 className="font-display text-3xl text-ink">{tutor.full_name}</h1>
            <VerifiedBadge status={tutor.verification_status} />
            <p className="text-muted">{tutor.headline}</p>
            <StarRating value={tutor.rating_avg} showValue />
            <p className="text-sm text-ink">{formatMoney(tutor.hourly_fee, tutor.currency)} / hour</p>
          </div>
          <FavoriteButton tutorId={tutor.tutor_id} />
        </div>
        <p className="whitespace-pre-line text-ink/90">{tutor.bio}</p>
        <ReviewsSection tutorId={tutor.tutor_id} />
      </div>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <BookingPanel tutor={tutor} />
      </aside>
    </Container>
  );
}

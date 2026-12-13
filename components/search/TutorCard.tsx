import Link from 'next/link';
import { MapPin, Monitor } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { StarRating } from '@/components/ui/StarRating';
import { VerifiedBadge } from '@/components/profile/VerifiedBadge';
import FavoriteButton from '@/components/search/FavoriteButton';
import { formatMoney } from '@/lib/format';
import type { TutorDirectoryRow } from '@/lib/types';

/**
 * One tutor in the search results. The whole card is a link to the profile
 * (stretched-link pattern); the heart and badge sit above the link with `relative z-10`.
 */
export function TutorCard({ tutor }: { tutor: TutorDirectoryRow }) {
  const shown = tutor.subjects.slice(0, 3);
  const more = tutor.subjects.length - shown.length;
  const online = tutor.teaching_mode === 'online' || tutor.teaching_mode === 'both';
  const inPerson = tutor.teaching_mode === 'in_person' || tutor.teaching_mode === 'both';
  const place = [tutor.city, tutor.country].filter(Boolean).join(', ');

  return (
    <Card interactive className="group relative flex h-full flex-col p-5">
      <FavoriteButton tutorId={tutor.tutor_id} className="absolute right-4 top-4 z-10" />

      <div className="flex items-start gap-4 pr-8">
        <div className="overflow-hidden rounded-full">
          <Avatar
            name={tutor.full_name}
            src={tutor.avatar_url}
            size="lg"
            className="transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none"
          />
        </div>
        <div className="min-w-0 space-y-1.5">
          <h3 className="truncate font-sans text-lg font-semibold leading-tight text-ink">
            <Link
              href={`/tutors/${tutor.tutor_id}`}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary/60"
            >
              {tutor.full_name}
            </Link>
          </h3>
          <div className="relative z-10 w-fit">
            <VerifiedBadge status={tutor.verification_status} size="sm" />
          </div>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-muted">{tutor.headline}</p>

      {shown.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Subjects">
          {shown.map((s) => (
            <li key={s} className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
              {s}
            </li>
          ))}
          {more > 0 && <li className="rounded-full px-1.5 py-1 text-xs text-muted">+{more}</li>}
        </ul>
      )}

      <div className="mb-4 mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        {tutor.rating_count > 0 ? (
          <span className="inline-flex items-center gap-1">
            <StarRating value={tutor.rating_avg} size={14} showValue />
            <span>({tutor.rating_count})</span>
          </span>
        ) : (
          <Badge tone="accent">New</Badge>
        )}
        {online && (
          <span className="inline-flex items-center gap-1">
            <Monitor className="h-4 w-4" aria-hidden /> Online
          </span>
        )}
        {inPerson && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4" aria-hidden /> In person
          </span>
        )}
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
        <div>
          {place && <p className="text-xs text-muted">{place}</p>}
          <p className="text-lg font-semibold text-ink">
            {formatMoney(tutor.hourly_fee, tutor.currency)}
            <span className="text-sm font-normal text-muted">/hr</span>
          </p>
        </div>
        <span
          aria-hidden
          className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-xl border border-line px-3 text-sm font-medium text-primary transition-colors group-hover:border-primary group-hover:bg-primary/5"
        >
          View profile
        </span>
      </div>
    </Card>
  );
}

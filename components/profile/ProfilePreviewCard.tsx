import { Eye, MapPin, MonitorSmartphone } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { VerifiedBadge } from '@/components/profile/VerifiedBadge';
import { formatMoney, levelLabel, modeLabel } from '@/lib/format';
import type { EducationLevel, TeachingMode, VerificationStatus } from '@/lib/types';

/** Compact "how students will see you" card, rendered live beside the profile form. */
export function ProfilePreviewCard({
  name,
  avatarUrl,
  headline,
  hourlyFee,
  currency,
  city,
  country,
  serviceArea,
  teachingMode,
  subjects,
  levels,
  status,
}: {
  name: string;
  avatarUrl: string | null;
  headline: string;
  hourlyFee: number;
  currency: string;
  city: string | null;
  country: string | null;
  serviceArea: string | null;
  teachingMode: TeachingMode;
  subjects: string[];
  levels: EducationLevel[];
  status: VerificationStatus;
}) {
  const place = teachingMode !== 'online' && serviceArea ? serviceArea : [city, country].filter(Boolean).join(', ');
  return (
    <article aria-label="Profile preview" className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
      <p className="flex items-center gap-2 font-semibold text-ink">
        <Eye className="h-4 w-4 text-primary" aria-hidden /> Student preview
      </p>
      <p className="mt-1 text-xs text-muted">How your listing will appear to students.</p>
      <div className="mt-4 flex items-start gap-4 border-t border-line pt-4">
        <Avatar src={avatarUrl} name={name || 'Your name'} size="lg" />
        <div className="min-w-0 space-y-1.5">
          <h3 className="truncate font-sans text-lg font-semibold text-ink">{name || 'Your name'}</h3>
          <VerifiedBadge status={status} size="sm" />
        </div>
      </div>
      <p className="mt-4 line-clamp-2 text-sm text-ink">{headline || 'Your headline appears here'}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(subjects.length ? subjects.slice(0, 4) : ['Subjects']).map((s) => (
          <Badge key={s} tone="primary">
            {s}
          </Badge>
        ))}
        {subjects.length > 4 && <Badge>+{subjects.length - 4}</Badge>}
      </div>
      {levels.length > 0 && (
        <p className="mt-2 line-clamp-1 text-xs text-muted">{levels.map(levelLabel).join(' · ')}</p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm">
        <span className="flex items-center gap-1 text-muted">
          {teachingMode === 'online' ? <MonitorSmartphone className="h-4 w-4" aria-hidden /> : <MapPin className="h-4 w-4" aria-hidden />}
          {teachingMode === 'online' ? modeLabel(teachingMode) : place || 'Your area'}
        </span>
        <span className="text-lg font-semibold text-ink">
          {hourlyFee > 0 ? formatMoney(hourlyFee, currency) : 'Set your fee'}
          {hourlyFee > 0 && <span className="text-sm font-normal text-muted"> / hour</span>}
        </span>
      </div>
    </article>
  );
}

import { formatInTimeZone } from 'date-fns-tz';
import { formatDistanceToNowStrict } from 'date-fns';
import { LEVELS } from '@/lib/constants';
import type { EducationLevel, SessionMode, TeachingMode } from '@/lib/types';

export function formatMoney(amount: number, currency = 'PKR'): string {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount)}`;
  }
}

export function formatDateTime(iso: string, tz: string, pattern = 'EEE d MMM, h:mm a'): string {
  return formatInTimeZone(new Date(iso), tz, pattern);
}

export function formatDateRange(startIso: string, endIso: string, tz: string): string {
  return `${formatInTimeZone(new Date(startIso), tz, 'EEE d MMM, h:mm a')} – ${formatInTimeZone(
    new Date(endIso),
    tz,
    'h:mm a',
  )}`;
}

export function timeAgo(iso: string): string {
  return `${formatDistanceToNowStrict(new Date(iso))} ago`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function dayName(dayOfWeek: number, short = false): string {
  const name = DAYS[dayOfWeek] ?? '';
  return short ? name.slice(0, 3) : name;
}

export function levelLabel(level: EducationLevel): string {
  return LEVELS.find((l) => l.value === level)?.label ?? level;
}

export function modeLabel(mode: TeachingMode | SessionMode): string {
  if (mode === 'in_person') return 'In person';
  if (mode === 'both') return 'Online & in person';
  return 'Online';
}

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

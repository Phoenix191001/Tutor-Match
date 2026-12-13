import type { BookingWithParties } from '@/lib/types';

/** 2026-12-15T13:00:00Z -> 20261215T130000Z (iCalendar UTC date-time) */
const icsTime = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/** iCalendar text escaping: backslash, semicolon, comma, newline */
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Build a one-event .ics file for a booking and download it (no server needed). */
export function downloadIcs(b: BookingWithParties, withName: string) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TutorMatch//Lessons//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${b.id}@tutormatch`,
    `DTSTAMP:${icsTime(new Date().toISOString())}`,
    `DTSTART:${icsTime(b.starts_at)}`,
    `DTEND:${icsTime(b.ends_at)}`,
    `SUMMARY:${esc(`${b.subject_name} lesson with ${withName}`)}`,
    `DESCRIPTION:${esc(`${b.mode === 'online' ? 'Online' : 'In person'} lesson booked on TutorMatch.${b.note ? ` Note: ${b.note}` : ''}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tutormatch-${b.subject_name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${b.starts_at.slice(0, 10)}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

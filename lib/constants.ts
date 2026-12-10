import type { DocType, EducationLevel } from '@/lib/types';

export const LEVELS: { value: EducationLevel; label: string }[] = [
  { value:'primary', label:'Primary (1–5)' }, { value:'middle', label:'Middle (6–8)' },
  { value:'matric', label:'Matric (9–10)' }, { value:'o_level', label:'O Level' },
  { value:'a_level', label:'A Level' }, { value:'intermediate', label:'Intermediate (FSc/FA/ICS)' },
  { value:'undergraduate', label:'Undergraduate' }, { value:'postgraduate', label:'Postgraduate' },
  { value:'professional', label:'Professional / Test prep' } ];
export const DURATIONS = [30, 60, 90, 120] as const;
export const SLOT_STEP_MINUTES = 30;
export const MIN_LEAD_HOURS = 2;          // earliest bookable time = now + 2h
export const MAX_DAYS_AHEAD = 60;
export const PAGE_SIZE = 12;
export const CURRENCIES = ['PKR', 'USD', 'GBP', 'AED', 'EUR', 'SAR', 'CAD', 'AUD'] as const;
export const TIMEZONES = ['Asia/Karachi','Asia/Dubai','Asia/Riyadh','Europe/London','Europe/Paris',
  'America/New_York','America/Chicago','America/Los_Angeles','America/Toronto','Australia/Sydney'] as const;
export const COUNTRIES: string[] = ['Pakistan','United Arab Emirates','Saudi Arabia','United Kingdom',
  'United States','Canada','Australia','Germany','France','Qatar','Oman','Kuwait','Bahrain','Turkey',
  'Malaysia','Ireland','Netherlands','Norway','Sweden','Other'];
export const DOC_TYPES: { value: DocType; label: string; help: string; required: 'always'|'one_of'|'optional' }[] = [
  { value:'identity', label:'Identity document', help:'CNIC / passport / national ID', required:'always' },
  { value:'police_certificate', label:'Police character certificate', help:'Issued by the relevant regional authority, or the official equivalent in your country', required:'always' },
  { value:'academic', label:'Academic qualification', help:'Degree or transcript', required:'one_of' },
  { value:'professional', label:'Professional credential', help:'Teaching licence, certificate or experience letter', required:'one_of' } ];
export const MAX_DOC_MB = 5;
export const ALLOWED_DOC_MIME = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_AVATAR_MB = 2;
export const VERIFICATION_COPY = {
  verified:   { label: 'Documents reviewed', tone: 'success' },
  pending:    { label: 'Review in progress', tone: 'warning' },
  rejected:   { label: 'Not yet verified',   tone: 'neutral' },
  unsubmitted:{ label: 'Not yet verified',   tone: 'neutral' },
} as const;
export const VERIFICATION_TOOLTIP =
  "An admin reviewed this tutor's submitted identity, qualification and police-certificate documents. This is a document review, not a government background check.";

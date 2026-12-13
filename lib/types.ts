export type UserRole = 'student' | 'parent' | 'tutor' | 'admin';
export type TeachingMode = 'online' | 'in_person' | 'both';
export type SessionMode = 'online' | 'in_person';
export type VerificationStatus = 'unsubmitted' | 'pending' | 'verified' | 'rejected';
export type DocType = 'identity' | 'academic' | 'professional' | 'police_certificate';
export type BookingStatus = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
export type EducationLevel =
  | 'primary' | 'middle' | 'matric' | 'o_level' | 'a_level'
  | 'intermediate' | 'undergraduate' | 'postgraduate' | 'professional';

export interface Profile {
  id: string; role: UserRole; full_name: string; avatar_url: string | null;
  country: string | null; city: string | null; created_at: string;
  /** Set only from the Supabase SQL editor (migration s_004). Missing before that migration runs. */
  is_super_admin?: boolean;
}
export interface Subject { id: number; name: string }

export interface TutorProfile {
  tutor_id: string; headline: string; bio: string; experience_years: number;
  hourly_fee: number; currency: string; levels: EducationLevel[]; teaching_mode: TeachingMode;
  country: string | null; city: string | null; service_area: string | null;
  timezone: string; is_published: boolean; created_at: string; updated_at: string;
}
/** Row of the public view `tutor_directory` (only published tutors). */
export interface TutorDirectoryRow {
  tutor_id: string; full_name: string; avatar_url: string | null; headline: string; bio: string;
  experience_years: number; hourly_fee: number; currency: string; levels: EducationLevel[];
  teaching_mode: TeachingMode; country: string | null; city: string | null;
  service_area: string | null; timezone: string; created_at: string;
  verification_status: VerificationStatus; rating_avg: number; rating_count: number;
  subjects: string[]; subject_ids: number[];
}
export interface AvailabilitySlot {
  id: string; tutor_id: string; day_of_week: number; start_time: string; end_time: string; // 'HH:MM:SS'
}
export interface Verification {
  tutor_id: string; status: VerificationStatus; note: string | null;
  submitted_at: string | null; reviewed_by: string | null; reviewed_at: string | null;
}
export interface TutorDocument {
  id: string; tutor_id: string; doc_type: DocType; storage_path: string; original_name: string;
  mime_type: string; size_bytes: number; consent_given: boolean; created_at: string;
}
export interface Booking {
  id: string; student_id: string; tutor_id: string; subject_id: number;
  starts_at: string; ends_at: string; mode: SessionMode; note: string | null;
  status: BookingStatus; decided_at: string | null; created_at: string;
}
export interface BookingWithParties extends Booking {
  subject_name: string;
  student: { id: string; full_name: string; avatar_url: string | null };
  tutor: { id: string; full_name: string; avatar_url: string | null; timezone: string };
  has_review: boolean;
}
export interface PublicReview {
  id: string; tutor_id: string; rating: number; comment: string | null;
  created_at: string; reviewer_first_name: string;
}
export interface NotificationRow {
  id: string; user_id: string; type: string; title: string; body: string;
  link: string | null; read_at: string | null; created_at: string;
}

// ---------- API envelope ----------
export type ErrorCode =
  | 'unauthenticated' | 'forbidden' | 'validation' | 'not_found' | 'conflict' | 'server';
export interface ApiOk<T> { data: T }
export interface ApiErr { error: { code: ErrorCode; message: string } }

// ---------- search ----------
export interface TutorSearchParams {
  q?: string;                 // free text: name / headline / subject
  subjectId?: number;
  level?: EducationLevel;
  country?: string; city?: string;
  mode?: SessionMode;         // 'online' matches online|both, 'in_person' matches in_person|both
  minFee?: number; maxFee?: number;
  minRating?: number;
  verifiedOnly?: boolean;
  sort?: 'relevance' | 'rating' | 'fee_asc' | 'fee_desc' | 'newest';
  page?: number;              // 1-based
  pageSize?: number;          // default PAGE_SIZE (12)
}
export interface TutorSearchResult {
  items: TutorDirectoryRow[]; total: number; page: number; pageSize: number;
}
export interface SlotsResponse { slots: { startsAt: string; endsAt: string }[]; timezone: string }
export interface BookingCreateInput {
  tutorId: string; subjectId: number; startsAt: string;  // ISO UTC
  durationMinutes: 30 | 60 | 90 | 120; mode: SessionMode; note?: string;
}
export interface ReviewCreateInput { bookingId: string; rating: number; comment?: string }

# Architecture

## Stack
Next.js 14 (App Router, TypeScript) for pages **and** the backend (`app/api/**` route handlers) · Tailwind CSS with design tokens · Supabase (Postgres + Row Level Security, Auth, Storage) · zod validation · deployed on Vercel.

## Request lifecycle (example: a student requests a lesson)
1. **Browser** — the booking panel on `/tutors/[id]` asks `GET /api/tutors/[id]/slots?date=&duration=` for free times and shows them in the viewer's timezone.
2. **Route handler** — `POST /api/bookings` runs on the server:
   - `requireRole(['student','parent'])` reads the Supabase session cookie (401/403 otherwise);
   - `parseBody(zod schema)` validates the JSON (400 with a field message otherwise);
   - re-checks the tutor is published, teaches the subject and mode, and that the start time is one of the free slots (`lib/booking-rules.ts` — the **same** code that produced the slots);
   - inserts the row **as the signed-in user**, so RLS applies.
3. **Postgres** — RLS policy `bookings_insert` only allows students/parents to book published tutors; trigger `enforce_booking_rules` keeps new bookings `pending` and in the future; trigger `trg_booking_notify` writes a notification for the tutor.
4. **Response** — `{ data: { booking } }` (201) or `{ error: { code, message } }` with 400/401/403/404/409; the panel shows a success state or a friendly toast.

## Row Level Security (who sees what)
| Table / view | Rule |
|---|---|
| `tutor_directory` (view) | published tutors only, safe columns — what search, cards and profiles read |
| `public_reviews` (view) | reviews with the reviewer's **first name only** |
| `bookings` | only the booking's student or tutor (and admins) |
| `reviews` | insert only by the booking's student, only when `completed`, once (unique `booking_id`) |
| `favorites`, `notifications` | only the owner |
| `documents` + storage bucket `verification-docs` | only the tutor who uploaded and admins |

Extra function (migration `m_001`): `tutor_busy_ranges(tutor, from, to)` — security definer, returns **only** start/end times of a published tutor's accepted lessons (max 3 days), so visitors' slot lists can hide taken times without exposing bookings.

## Booking rules (enforced in the database)
- Two **accepted** lessons of one tutor can never overlap (exclusion constraint → HTTP 409 "overlaps a lesson you already accepted").
- Only the tutor accepts/declines; either side cancels a pending/accepted booking; either side marks an accepted lesson completed **after it ends**.
- A student cannot request the same tutor at the same start twice while it is pending/accepted (unique index → 409).

## Time-zone rule
- Postgres stores `timestamptz` (UTC).
- `availability_slots` hold wall-clock times in the **tutor's** timezone (e.g. 17:00–21:00 Asia/Karachi).
- The slot generator converts with `fromZonedTime` (no manual hour arithmetic); the UI formats with `formatInTimeZone(iso, viewerTz)` and shows the tutor's own time underneath when the zones differ.

## Search (Feature 5 / 6)
The URL query string is the single source of truth (`?q=&subjectId=&mode=&level=&minFee=…`). The first page is rendered on the server; later changes update the URL with `history.replaceState` and fetch `GET /api/tutors`, which reads only `tutor_directory`. "Best match" lists tutors with reviewed documents first.

## Notifications
Written by database triggers (booking requested / accepted / declined / cancelled, review received, documents reviewed). The bell polls `GET /api/notifications` every 30 s while the tab is visible; `POST /api/notifications/read` marks one or all as read.

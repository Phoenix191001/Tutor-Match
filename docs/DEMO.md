# 7-minute demo script

Before the demo: open the deployed site in **three browser profiles** — Student (`zara.hussain@tutormatch.demo`), Tutor (`hira.javed@tutormatch.demo` or a freshly registered tutor), Admin (Saad's admin account). Password for demo accounts: `Demo@12345`. Have the GitHub repo and (optionally) the Jira board open in tabs.

> Setup note: email confirmation is turned **off** in Supabase for the semester demo so new accounts can sign in immediately; a production launch would turn it back on (the UI handles both).

| Time | Who | Show | Say |
|---|---|---|---|
| 0:00–0:45 | Saad | Home page | The problem (finding trustworthy tutors via WhatsApp groups is slow) and the one-sentence idea. Point at the honest trust section: *a document review, not a background check*. |
| 0:45–2:00 | Saad | Register a tutor → profile → availability → upload documents → submit | Features 1, 2, 7, 3. Documents go to a **private** bucket; consent is required. |
| 2:00–2:45 | Saad | Admin → verification queue → open tutor → Verified | Feature 4. The tutor gets a notification; the public badge turns green. |
| 2:45–3:45 | Mohsin | `/tutors`: type "math", pick the subject, filters (online, A Level, fee slider), sort; copy the URL into a new tab | Features 5–6. The URL holds the search; results come only from a public view, so unpublished tutors never appear. |
| 3:45–4:45 | Mohsin | Tutor profile → Request a lesson (day strip, length, time, note) → Send | Feature 8. Only free times inside the tutor's availability; times shown in your timezone. |
| 4:45–5:45 | Mohsin | Tutor tab: `/tutor/requests` → Accept; show a second overlapping request with the conflict tag | Feature 9. The database refuses double bookings (exclusion constraint). Student dashboard shows "Accepted" and a notification. |
| 5:45–6:30 | Mohsin | Past tab: Mark completed (seeded past lesson) → Leave a review → profile shows it; tutor `/tutor/reviews` | Feature 10. Only the student of a completed lesson, once; only first names shown. |
| 6:30–7:00 | Both | GitHub: branches + PRs per feature; README | Each feature on its own branch with tests in the PR. How AI was used and checked (docs/AI-USAGE.md). |

## Questions the instructor may ask (short answers)

**Where is the backend?** In the same Next.js app: `app/api/**` route handlers validate input with zod, check the role, and talk to Supabase Postgres.

**How do you stop a student reading someone else's booking?** Row Level Security: the `bookings` policy only returns rows where you are the student or the tutor. Even a hand-made request gets "not found".

**How do you prevent double booking?** A Postgres exclusion constraint on accepted bookings of the same tutor with overlapping time ranges; the API turns the error into a friendly 409.

**Why is the anon key in the browser — isn't that a secret?** It is the publishable key; RLS protects the data. The service-role key is only used by the local seed script and never deployed.

**How do time zones work?** UTC in the database; availability in the tutor's timezone; slots converted with `date-fns-tz`; shown in the viewer's timezone.

**Is "Documents reviewed" a background check?** No — an admin reviewed the uploaded ID, qualification and police certificate. We say so everywhere.

**What would you add next?** Payments through a provider (never storing cards), video-call links, email notifications, tutor payouts, reporting/blocking.

**How did you use AI, and how do you know the code is right?** See `docs/AI-USAGE.md`: contract first, database rules as the final guard, every feature tested with forged requests and in the browser before review.

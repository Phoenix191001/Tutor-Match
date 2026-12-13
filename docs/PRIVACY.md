# Privacy

TutorMatch collects the minimum needed to match students with tutors and to let an admin review tutor documents.

## What we store and why
| Data | Who provides it | Why | Who can see it |
|---|---|---|---|
| Name, email, password (hashed by Supabase Auth), account type | everyone | sign-in, showing who you are | you; tutors see the names of students who booked them |
| Country, city, service area | everyone / tutors | matching by location — **never a home address** | public for tutors (city / area only) |
| Tutor profile: photo, headline, bio, subjects, levels, fee, modes, timezone | tutors | the public profile | everyone, once the tutor publishes |
| Identity, qualification, police-certificate documents | tutors, with explicit consent | admin document review | **only the tutor and TutorMatch admins** (private storage bucket + RLS) |
| Verification status | admins | the badge | everyone sees only "Documents reviewed" / "Review in progress" / "Not yet verified" — never "rejected" |
| Availability, bookings, notes | tutors / students | scheduling | the two people in the booking |
| Reviews (rating + comment) | students after a completed lesson | helping others choose | everyone, with the reviewer's **first name only** |
| Favorites, notifications | system / you | convenience | only you |

## What we never collect
Payment cards or bank details (lessons are paid directly between student and tutor), CNIC numbers as data fields, precise home addresses, location tracking.

## How it is enforced
- **Row Level Security** on every table: the database itself refuses reads and writes that the signed-in user is not allowed to make, even if the app had a bug.
- Documents live in a **private** storage bucket; admins get short-lived (5-minute) signed links.
- The only key in the browser is the publishable (anon) key; the service-role key is used only by the local seed script and is never deployed.
- Verification is described honestly: a **document review, not a government background check**.

## Retention and deletion
- A user can ask an admin to delete their account; deleting the auth user cascades to their profile, tutor profile, documents (rows + files), bookings, reviews, favorites and notifications.
- Tutors can delete an uploaded document while it is not under review.
- Demo accounts (`@tutormatch.demo`) can be removed in bulk with `npm run seed:demo -- --reset`.

# TutorMatch — Find. Verify. Learn.

TutorMatch helps students and parents find and book suitable tutors — online or in person, in Pakistan and abroad — through searchable profiles, booking management, reviews and a document-based tutor verification process.

> Web Technologies semester project · Instructor: Sir Muhammad Umair Khan
> Team: **Saad Azfar (027)** · **Syed Mohsin Raza (023)**

---

## Features

| # | Feature | What users can do | Owner |
|---|---|---|---|
| 1 | User registration | Students, parents and tutors create accounts and choose a type | Saad |
| 2 | Tutor profiles | Photo, bio, experience, subjects, levels, teaching modes | Saad |
| 3 | Document submission | Tutors privately upload ID, qualification and police certificate | Saad |
| 4 | Verification status | Admins mark tutors pending / verified / rejected; the public sees a badge only | Saad |
| 5 | Tutor discovery | Search by subject, name, country or city; sort; shareable URLs | Mohsin |
| 6 | Advanced filters | Fee range, level, mode, location, rating, "documents reviewed only" | Mohsin |
| 7 | Tutor availability | Weekly time slots tutors publish | Saad |
| 8 | Booking requests | Request an online / in-person lesson in a free slot (timezone aware) | Mohsin |
| 9 | Booking management | Tutors accept / decline; everyone can view, cancel, complete | Mohsin |
| 10 | Reviews and history | Rate completed lessons; lesson history; reviews on profiles | Mohsin |

Also: homepage, notifications (bell + page), favorites, demo data, docs (Mohsin) · design system, styleguide, auth, admin (Saad).

**Verification wording:** "Documents reviewed" means an admin reviewed the uploaded identity, qualification and police-certificate documents. It is a **document review, not a government background check**.

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages| N[Next.js 14 App Router<br/>server components]
  B -->|fetch JSON| A[Route handlers<br/>app/api/**]
  N --> S[(Supabase Postgres<br/>RLS on every table)]
  A --> S
  A --> ST[(Supabase Storage<br/>private documents bucket)]
  A --> AU[Supabase Auth<br/>session cookie]
```

- **Frontend + backend in one repo:** pages in `app/**`, JSON APIs in `app/api/**` (envelope `{ data }` / `{ error: { code, message } }`).
- **Database rules live in Postgres:** Row Level Security decides who sees which rows; triggers enforce booking rules (no double booking, who may accept/cancel/complete) and write notifications.
- **Time rule:** the database stores UTC; tutor availability is wall-clock time in the tutor's timezone; the UI shows times in the viewer's timezone (`date-fns-tz`).

More: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Project structure (condensed)

```
app/                 pages + app/api/** route handlers
  tutors/            search (F5/F6) and public profile (F2)
  dashboard/         student overview, bookings, favorites
  tutor/             tutor area (profile, documents, availability, requests, reviews)
  admin/             verification review (F4)
components/          ui/ (design system), search/, booking/, dashboard/, reviews/, notifications/, home/ …
lib/                 api.ts, auth.ts, types.ts, search.ts, booking-rules.ts, bookings.ts, reviews.ts, validation/
supabase/            schema.sql (shared) + migrations/ (s_ = Saad, m_ = Mohsin, add-only)
scripts/seed-demo.mjs  demo accounts, tutors, availability, bookings
docs/                architecture, testing, demo script, privacy, AI usage
```

## Run locally (≈5 minutes)

Requirements: Node 20+, a Supabase project (the team's shared one, or your own with `supabase/schema.sql` + `supabase/migrations/*.sql` applied).

```bash
git clone https://github.com/Phoenix191001/Tutor-Match.git
cd Tutor-Match
npm install
cp .env.example .env.local      # then fill in the values below
npm run dev                     # http://localhost:3000
```

### Environment variables (`.env.local`, never committed)

| Name | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | app + Vercel | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | app + Vercel | the **publishable / anon** key (safe: RLS protects data) |
| `NEXT_PUBLIC_SITE_URL` | app + Vercel | `http://localhost:3000` locally, the Vercel URL in production |
| `SUPABASE_SERVICE_ROLE_KEY` | **local only** | only for `npm run seed:demo`; never on Vercel, never `NEXT_PUBLIC_` |

### Demo data

```bash
npm run seed:demo            # demo tutors, students, availability and upcoming bookings
npm run seed:demo -- --reset # remove all @tutormatch.demo users
```

Optional past lessons + reviews (for history/review screens): paste `supabase/migrations/m_002_demo_past_lessons.sql` into the Supabase SQL editor. Demo password for every account: `Demo@12345` — e.g. `zara.hussain@tutormatch.demo` (student), `hira.javed@tutormatch.demo` (tutor).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run verify` | Lint + typecheck + production build (run before every push) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run seed:demo` | Demo data (needs the service-role key locally) |

## Deployment

Vercel builds `main` automatically. Set the three `NEXT_PUBLIC_*` variables for Production and Preview, add the Vercel URL to Supabase → Authentication → URL configuration (Site URL + redirect URLs). Never add the service-role key to Vercel.

## Team & contributions

| Area | Saad Azfar | Syed Mohsin Raza |
|---|---|---|
| Features | F1 registration, F2 profiles, F3 documents, F4 verification, F7 availability | F5 discovery, F6 filters, F8 booking requests, F9 booking management, F10 reviews & history |
| Platform | Supabase & Vercel setup, Jira backlog, design system, styleguide, auth | homepage, notifications, favorites, demo data, docs |
| Migrations | `s_001` data API grants | `m_001` tutor busy ranges, `m_002` demo past lessons (optional) |

Every feature was built on its own branch and pull request (`feat/TM-<n>-…`) — see the repository history.

## Docs

- [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [Demo script](docs/DEMO.md) · [Privacy](docs/PRIVACY.md) · [How we used AI](docs/AI-USAGE.md)

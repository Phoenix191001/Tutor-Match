# TutorMatch starter kit

This is the shared foundation of the project. It is **byte-for-byte identical for both teammates**.
Both people copy it into their clone of the repo; Git merges identical files without conflicts, so it
does not matter who pushes first.

It contains: configs, design tokens + `components/ui/*`, layout (navbar, tab bar, footer), `lib/*`
(types, constants, formatters, api/auth/supabase helpers), `middleware.ts`, the database
(`supabase/schema.sql`), a demo-data script, CI, placeholders for every cross-feature component, and
basic working versions of `/login`, `/api/auth/logout`, `/tutors/[id]`, `/tutor/*` layout and `/` so
that each teammate can run and test the whole app on their own.

Frozen files (do not edit; fix bugs through a tiny `fix/kit-<what>` branch): everything under
`components/ui/`, `components/layout/`, `lib/` (except `lib/validation/*`), `middleware.ts`, config files,
`app/globals.css`, `app/layout.tsx`, `supabase/schema.sql`.
Placeholders that a teammate later overwrites completely: see ownership map in the workflow document.

Verify the kit is intact: `sha256sum -c STARTER_KIT.sha256` (every line must say OK).

Known gaps by design (each is built by its owner later, nothing breaks meanwhile):
`/register`, `/forgot-password` (Task S2), the full tutor area pages (S3-S6), `/admin/*` (S5), `/dashboard*`
and `/notifications` (Mohsin). Until then use the seeded demo accounts through `/login`
(password `Demo@12345`, e.g. `ayesha.khan@tutormatch.demo` tutor, `zara.hussain@tutormatch.demo` student).
Run `npm run seed:demo` once (needs the service-role key in `.env.local`).

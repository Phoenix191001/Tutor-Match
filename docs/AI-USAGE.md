# How we used AI

Both team members used an AI coding assistant (Claude Code) under a shared written contract (`TutorMatch_AI_Workflow_*.md`): a fixed schema, API shapes, file ownership and design system, so two assistants working in parallel produced code that fits together.

## What the AI did
- Wrote first drafts of pages, components, route handlers and SQL migrations, one feature at a time on its own branch.
- Ran the checks itself: `npm run verify` (lint + typecheck + build), API calls with good and **bad** inputs, browser tests with real demo accounts (Playwright), phone width, light/dark mode, keyboard-only use and slow-network tests.
- Wrote commit messages, pull-request descriptions and these docs.

## What the humans did
- Decided the product, the split of features and the rules (no payments, honest verification wording, privacy).
- Reviewed every feature in the running app before approving it ("READY FOR REVIEW" → "approved"), asked for changes, and approved each push.
- Ran the database migrations in the Supabase dashboard and supplied credentials.

## How AI-generated code was checked
1. **Contract first** — types, API envelopes and database rules were fixed before code, so generated code had to fit them.
2. **The database is the final guard** — RLS policies and triggers enforce permissions and booking rules even if UI or API code were wrong; tests deliberately sent forged requests (wrong user, wrong role, double booking, reviewing someone else's lesson) and confirmed the refusals.
3. **Every feature was tested in a real browser** with demo accounts before review; results are in each pull request's "Test results" table.
4. **Bugs found by testing were fixed and listed** in each PR (e.g. an invisible slider thumb, a timezone bug in the seed script, a race where a quick subject pick was overwritten, a page widening on phones).
5. Things the AI could **not** verify were reported as "not tested" instead of being claimed.

## Limits we are aware of
AI can produce code that looks right but is subtly wrong (timezones, race conditions, access rules). That is why tests target exactly those areas, and why the team can explain each file in the demo.

# Testing

Every feature was tested in a real browser with demo accounts before review (details in each pull request's "Test results" table). This page lists the three tests from the proposal and the final integration script to run on the **deployed** site.

Demo password for all accounts: `Demo@12345`. Students: `zara.hussain@`, `ali.raza@`; parent: `mr.imran.sheikh@`; tutors: `ayesha.khan@`, `hira.javed@`, `bilal.ahmed@`, … (all `@tutormatch.demo`).

## The three proposal tests

| # | Test | Steps | Expected | Result |
|---|---|---|---|---|
| 1 | Profile data persists | Tutor fills profile (subjects, levels, fee, mode, city, photo) → save → log out → log in | Same data shown | _fill in_ |
| 2a | Search + filters work | `/tutors`: search "math", city Lahore, mode in person, max fee 2000 | Matching tutors listed with badge; URL shows the filters | ✅ (M2/M3 PRs: e.g. Matric + in person + ≤ 2000 + Lahore → only Hamza) |
| 2b | Documents stay private | Another tutor tries to open the first tutor's document link / storage path | Access denied | _fill in (Saad)_ |
| 3a | Booking request | Student picks a free time and sends a request | Request saved as pending; tutor notified | ✅ (M4 PR) |
| 3b | No double booking | Tutor accepts one request; a second overlapping request cannot be accepted | Conflict tag + friendly 409; slot hidden for others | ✅ (M5 PR) |

## Integration script (deployed site, three browser profiles: student, tutor, admin)

| # | Step | Expected | Result |
|---|---|---|---|
| 1 | Register tutor (role Tutor) | Lands on `/tutor` with a profile checklist | |
| 2 | Fill profile → save → log out → log in | Data still there (Test 1) | |
| 3 | Add availability Mon–Fri 17:00–20:00 | Saved; shown on public profile | |
| 4 | Upload ID, police certificate, degree (+ consent) → submit | "Review in progress" | |
| 5 | Another tutor opens the first tutor's document URL | Access denied (Test 2b) | |
| 6 | Admin → `/admin/verification` → open tutor → **Verified** | Tutor notified; badge "Documents reviewed" | |
| 7 | Publish profile | Tutor appears in search | |
| 8 | Student: search "math", city Lahore, in person, fee ≤ 2000 | Tutor listed with badge; URL reflects filters (Test 2a) | |
| 9 | Student requests tomorrow 18:00, 60 min, in person | Success state; tutor notified | |
| 10 | Tutor `/tutor/requests` → Accept | Student sees "Accepted" in `/dashboard/bookings` (Test 3) | |
| 11 | Second student requests the same slot | Slot not offered / conflict message; no double booking | |
| 12 | Student cancels a pending request; tutor cancels an accepted one | Both dashboards update; notifications sent | |
| 13 | Past accepted lesson → Mark completed → student leaves 5★ review | Review on profile; average updates; cannot review twice | |
| 14 | Student favorites a tutor; opens `/dashboard/favorites` | Saved after refresh | |
| 15 | Student opens `/admin/verification` | Redirected away | |
| 16 | Phone width pass of steps 1, 8, 9 | No horizontal scroll; tap targets usable | |

## Automated checks
`npm run verify` (ESLint + TypeScript + production build) must pass before every push. GitHub Actions runs the same check on pull requests.

## Lighthouse (home page, mobile)
| Metric | Target | Measured |
|---|---|---|
| Performance | ≥ 85 | _fill in on the deployed site_ |
| Accessibility | ≥ 95 | _fill in_ |

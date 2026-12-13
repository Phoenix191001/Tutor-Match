-- m_002_demo_past_lessons.sql  (Mohsin, DEMO DATA ONLY — optional, run by a person in the Supabase SQL editor)
--
-- Why: reviews, lesson history and "Mark completed" need lessons in the PAST. The booking trigger
-- (enforce_booking_rules) rightly refuses to create bookings that start in the past, even for the
-- service role, so `npm run seed:demo` cannot add them. This script adds a few past lessons for the
-- @tutormatch.demo accounts only, by skipping triggers INSIDE ONE TRANSACTION (`set local` ends with it).
--
-- Safe to run more than once (each row is skipped if it already exists). Touches demo accounts only.
-- Does NOT change the schema. Do NOT run against real user data.

begin;
set local session_replication_role = replica;   -- triggers off for this transaction only

with demo as (
  select * from (values
    -- student email,                   tutor email,                     subject,            days ago, hour UTC, minutes, status,      rating, comment
    ('zara.hussain@tutormatch.demo',     'ayesha.khan@tutormatch.demo',   'Mathematics',      12, 13, 60, 'completed', 5, 'Ayesha explains algebra step by step. My test score went up a whole grade.'),
    ('zara.hussain@tutormatch.demo',     'hira.javed@tutormatch.demo',    'Economics',         9, 13, 60, 'completed', 4, 'Very clear on supply and demand. Would like more past-paper practice.'),
    ('zara.hussain@tutormatch.demo',     'bilal.ahmed@tutormatch.demo',   'Programming',       5, 14, 90, 'completed', null, null),
    ('ali.raza@tutormatch.demo',         'ayesha.khan@tutormatch.demo',   'Physics',          20, 12, 60, 'completed', 4, 'Good lesson on motion and forces.'),
    ('ali.raza@tutormatch.demo',         'emily.carter@tutormatch.demo',  'IELTS Preparation', 8, 18, 60, 'completed', 5, 'Emily gave me great speaking tips for the exam.'),
    ('mr.imran.sheikh@tutormatch.demo',  'fatima.noor@tutormatch.demo',   'Mathematics',      15, 12, 60, 'completed', 5, 'My son finally enjoys maths. Thank you!'),
    ('mr.imran.sheikh@tutormatch.demo',  'sana.malik@tutormatch.demo',    'English',           3, 12, 60, 'accepted',  null, null)
  ) as t(student_email, tutor_email, subject, days_ago, hour_utc, minutes, status, rating, comment)
),
resolved as (
  select s.id as student_id, tu.id as tutor_id, sub.id as subject_id,
         date_trunc('day', now()) - make_interval(days => d.days_ago) + make_interval(hours => d.hour_utc) as starts_at,
         d.minutes, d.status::booking_status as status, d.rating, d.comment
    from demo d
    join auth.users s  on s.email = d.student_email
    join auth.users tu on tu.email = d.tutor_email
    join public.subjects sub on sub.name = d.subject
),
inserted as (
  insert into public.bookings (student_id, tutor_id, subject_id, starts_at, ends_at, mode, note, status, decided_at, created_at)
  select r.student_id, r.tutor_id, r.subject_id, r.starts_at, r.starts_at + make_interval(mins => r.minutes),
         'online', 'Demo past lesson', r.status, r.starts_at - interval '1 day', r.starts_at - interval '2 days'
    from resolved r
   where not exists (select 1 from public.bookings b
                      where b.student_id = r.student_id and b.tutor_id = r.tutor_id and b.starts_at = r.starts_at)
  returning id, student_id, tutor_id, starts_at
)
insert into public.reviews (booking_id, student_id, tutor_id, rating, comment, created_at)
select i.id, i.student_id, i.tutor_id, r.rating, r.comment, i.starts_at + interval '3 hours'
  from inserted i
  join resolved r on r.student_id = i.student_id and r.tutor_id = i.tutor_id and r.starts_at = i.starts_at
 where r.rating is not null;

commit;

-- Check: select status, count(*) from public.bookings where note = 'Demo past lesson' group by status;
--        select count(*) from public.reviews;

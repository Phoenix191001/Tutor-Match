-- ============ TutorMatch schema v1 ============
create extension if not exists btree_gist;

-- ---------- enums ----------
create type user_role           as enum ('student','parent','tutor','admin');
create type teaching_mode       as enum ('online','in_person','both');
create type session_mode        as enum ('online','in_person');
create type verification_status as enum ('unsubmitted','pending','verified','rejected');
create type doc_type            as enum ('identity','academic','professional','police_certificate');
create type booking_status      as enum ('pending','accepted','declined','cancelled','completed');

-- ---------- helper: updated_at ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ---------- profiles (one per auth user) ----------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        user_role not null default 'student',
  full_name   text not null default '',
  avatar_url  text,
  country     text,
  city        text,
  created_at  timestamptz not null default now()
);

-- security-definer helpers (bypass RLS safely, avoid policy recursion)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
create or replace function public.auth_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

-- role can only be changed by an admin or from the SQL editor (auth.uid() is null there)
create or replace function public.protect_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'role cannot be changed';
  end if;
  return new;
end $$;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------- subjects ----------
create table public.subjects (
  id    serial primary key,
  name  text not null unique
);
insert into public.subjects (name) values
 ('Mathematics'),('Physics'),('Chemistry'),('Biology'),('English'),('Urdu'),('Computer Science'),
 ('Programming'),('Web Development'),('Data Science'),('Statistics'),('Economics'),('Accounting'),
 ('Business Studies'),('Islamiyat'),('Pakistan Studies'),('History'),('Geography'),('Psychology'),
 ('Quran & Tajweed'),('Arabic'),('French'),('German'),('Chinese'),('IELTS Preparation'),
 ('SAT Preparation'),('MDCAT Preparation'),('ECAT Preparation'),('General Science'),('Art & Design')
on conflict do nothing;

-- ---------- tutor_profiles ----------
create table public.tutor_profiles (
  tutor_id         uuid primary key references public.profiles(id) on delete cascade,
  headline         text not null default '' check (char_length(headline) <= 120),
  bio              text not null default '' check (char_length(bio) <= 2000),
  experience_years smallint not null default 0 check (experience_years between 0 and 60),
  hourly_fee       numeric(10,2) not null default 0 check (hourly_fee >= 0),
  currency         text not null default 'PKR',
  levels           text[] not null default '{}',
  teaching_mode    teaching_mode not null default 'online',
  country          text,
  city             text,
  service_area     text check (char_length(service_area) <= 120),
  timezone         text not null default 'Asia/Karachi',
  is_published     boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger tutor_profiles_updated before update on public.tutor_profiles
  for each row execute function public.set_updated_at();

create table public.tutor_subjects (
  tutor_id   uuid not null references public.tutor_profiles(tutor_id) on delete cascade,
  subject_id int  not null references public.subjects(id) on delete cascade,
  primary key (tutor_id, subject_id)
);

-- ---------- verification ----------
create table public.verifications (
  tutor_id     uuid primary key references public.tutor_profiles(tutor_id) on delete cascade,
  status       verification_status not null default 'unsubmitted',
  note         text,
  submitted_at timestamptz,
  reviewed_by  uuid references public.profiles(id),
  reviewed_at  timestamptz
);

create table public.documents (
  id             uuid primary key default gen_random_uuid(),
  tutor_id       uuid not null references public.tutor_profiles(tutor_id) on delete cascade,
  doc_type       doc_type not null,
  storage_path   text not null,
  original_name  text not null,
  mime_type      text not null,
  size_bytes     integer not null check (size_bytes > 0),
  consent_given  boolean not null default false check (consent_given),
  created_at     timestamptz not null default now()
);
create index documents_tutor_idx on public.documents(tutor_id);

-- tutor -> pending (only allowed when required documents exist)
create or replace function public.submit_verification() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from documents where tutor_id = auth.uid() and doc_type = 'identity')
     or not exists (select 1 from documents where tutor_id = auth.uid() and doc_type = 'police_certificate')
     or not exists (select 1 from documents where tutor_id = auth.uid() and doc_type in ('academic','professional'))
  then raise exception 'required documents missing'; end if;
  update verifications
     set status = 'pending', submitted_at = now(), note = null, reviewed_at = null, reviewed_by = null
   where tutor_id = auth.uid() and status in ('unsubmitted','rejected');
end $$;

-- ---------- availability (weekly recurring, in the tutor's timezone) ----------
create table public.availability_slots (
  id          uuid primary key default gen_random_uuid(),
  tutor_id    uuid not null references public.tutor_profiles(tutor_id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),   -- 0 = Sunday ... 6 = Saturday
  start_time  time not null,
  end_time    time not null,
  check (end_time > start_time)
);
create index availability_tutor_idx on public.availability_slots(tutor_id, day_of_week);

-- ---------- bookings ----------
create table public.bookings (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles(id) on delete cascade,
  tutor_id    uuid not null references public.profiles(id) on delete cascade,
  subject_id  int  not null references public.subjects(id),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  mode        session_mode not null,
  note        text check (char_length(note) <= 500),
  status      booking_status not null default 'pending',
  decided_at  timestamptz,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at),
  check (student_id <> tutor_id),
  -- a tutor can never have two ACCEPTED bookings that overlap
  constraint no_overlapping_accepted exclude using gist
    (tutor_id with =, tstzrange(starts_at, ends_at) with &&) where (status = 'accepted')
);
create unique index bookings_no_dup_request on public.bookings(student_id, tutor_id, starts_at)
  where status in ('pending','accepted');
create index bookings_tutor_idx   on public.bookings(tutor_id, starts_at);
create index bookings_student_idx on public.bookings(student_id, starts_at);

create or replace function public.enforce_booking_rules() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending' then raise exception 'new bookings must be pending'; end if;
    if new.starts_at <= now() then raise exception 'start time is in the past'; end if;
    return new;
  end if;
  if new.student_id <> old.student_id or new.tutor_id <> old.tutor_id
     or new.starts_at <> old.starts_at or new.ends_at <> old.ends_at then
    raise exception 'booking details cannot be changed';
  end if;
  if new.status = old.status then return new; end if;
  if auth.uid() is null then return new; end if;  -- SQL editor / maintenance
  if old.status = 'pending' and new.status in ('accepted','declined') and auth.uid() = old.tutor_id then
    new.decided_at := now(); return new;
  end if;
  if old.status in ('pending','accepted') and new.status = 'cancelled'
     and auth.uid() in (old.student_id, old.tutor_id) then return new; end if;
  if old.status = 'accepted' and new.status = 'completed'
     and auth.uid() in (old.student_id, old.tutor_id) and old.ends_at <= now() then return new; end if;
  raise exception 'invalid status change % -> %', old.status, new.status;
end $$;
create trigger booking_rules before insert or update on public.bookings
  for each row execute function public.enforce_booking_rules();

-- ---------- reviews ----------
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null unique references public.bookings(id) on delete cascade,
  student_id  uuid not null references public.profiles(id) on delete cascade,
  tutor_id    uuid not null references public.profiles(id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 1000),
  created_at  timestamptz not null default now()
);
create index reviews_tutor_idx on public.reviews(tutor_id, created_at desc);

-- ---------- favorites & notifications ----------
create table public.favorites (
  student_id uuid not null references public.profiles(id) on delete cascade,
  tutor_id   uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, tutor_id)
);
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  type       text not null,
  title      text not null,
  body       text not null default '',
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);

-- ---------- new-user trigger ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text := coalesce(new.raw_user_meta_data->>'role', 'student');
begin
  if r not in ('student','parent','tutor') then r := 'student'; end if;   -- admins are promoted manually
  insert into public.profiles (id, role, full_name, country, city)
  values (new.id, r::user_role, coalesce(new.raw_user_meta_data->>'full_name',''),
          new.raw_user_meta_data->>'country', new.raw_user_meta_data->>'city');
  if r = 'tutor' then
    insert into public.tutor_profiles (tutor_id, country, city)
    values (new.id, new.raw_user_meta_data->>'country', new.raw_user_meta_data->>'city');
    insert into public.verifications (tutor_id) values (new.id);
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- notification triggers ----------
create or replace function public.push_notification(p_user uuid, p_type text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, type, title, body, link) values (p_user, p_type, p_title, p_body, p_link);
$$;

create or replace function public.trg_booking_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare sname text; tname text;
begin
  select full_name into sname from profiles where id = new.student_id;
  select full_name into tname from profiles where id = new.tutor_id;
  if tg_op = 'INSERT' then
    perform push_notification(new.tutor_id,'booking_requested','New booking request',
      coalesce(nullif(sname,''),'A student') || ' requested a lesson.','/tutor/requests');
  elsif new.status is distinct from old.status then
    if new.status in ('accepted','declined') then
      perform push_notification(new.student_id,'booking_'||new.status,'Booking '||new.status,
        coalesce(nullif(tname,''),'Your tutor') || ' ' || new.status || ' your request.','/dashboard/bookings');
    elsif new.status = 'cancelled' then
      perform push_notification(
        case when auth.uid() = new.student_id then new.tutor_id else new.student_id end,
        'booking_cancelled','Booking cancelled','A booking was cancelled.',
        case when auth.uid() = new.student_id then '/tutor/requests' else '/dashboard/bookings' end);
    end if;
  end if;
  return new;
end $$;
create trigger booking_notify after insert or update on public.bookings
  for each row execute function public.trg_booking_notify();

create or replace function public.trg_verification_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('verified','rejected') then
    perform push_notification(new.tutor_id,'verification_'||new.status,
      case when new.status='verified' then 'Your documents were reviewed' else 'Your documents need attention' end,
      coalesce(new.note,''),'/tutor/documents');
  end if;
  return new;
end $$;
create trigger verification_notify after update on public.verifications
  for each row execute function public.trg_verification_notify();

create or replace function public.trg_review_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform push_notification(new.tutor_id,'review_received','New review',
    'You received a ' || new.rating || '-star review.','/tutor/reviews');
  return new;
end $$;
create trigger review_notify after insert on public.reviews
  for each row execute function public.trg_review_notify();

-- ---------- public views (safe columns only) ----------
create view public.tutor_directory as
select tp.tutor_id, p.full_name, p.avatar_url, tp.headline, tp.bio, tp.experience_years,
       tp.hourly_fee, tp.currency, tp.levels, tp.teaching_mode, tp.country, tp.city,
       tp.service_area, tp.timezone, tp.created_at,
       coalesce(v.status, 'unsubmitted'::verification_status) as verification_status,
       coalesce((select round(avg(r.rating)::numeric, 2) from public.reviews r where r.tutor_id = tp.tutor_id), 0) as rating_avg,
       (select count(*) from public.reviews r where r.tutor_id = tp.tutor_id)::int as rating_count,
       coalesce((select array_agg(s.name order by s.name) from public.tutor_subjects ts
                 join public.subjects s on s.id = ts.subject_id where ts.tutor_id = tp.tutor_id), '{}') as subjects,
       coalesce((select array_agg(ts.subject_id order by ts.subject_id) from public.tutor_subjects ts
                 where ts.tutor_id = tp.tutor_id), '{}') as subject_ids
from public.tutor_profiles tp
join public.profiles p on p.id = tp.tutor_id
left join public.verifications v on v.tutor_id = tp.tutor_id
where tp.is_published;

create view public.public_reviews as
select r.id, r.tutor_id, r.rating, r.comment, r.created_at,
       split_part(p.full_name, ' ', 1) as reviewer_first_name
from public.reviews r join public.profiles p on p.id = r.student_id;

grant select on public.tutor_directory, public.public_reviews to anon, authenticated;
grant execute on function public.submit_verification() to authenticated;

-- ============ ROW LEVEL SECURITY ============
alter table public.profiles           enable row level security;
alter table public.subjects           enable row level security;
alter table public.tutor_profiles     enable row level security;
alter table public.tutor_subjects     enable row level security;
alter table public.verifications      enable row level security;
alter table public.documents          enable row level security;
alter table public.availability_slots enable row level security;
alter table public.bookings           enable row level security;
alter table public.reviews            enable row level security;
alter table public.favorites          enable row level security;
alter table public.notifications      enable row level security;

-- profiles
create policy profiles_select on public.profiles for select using (
  id = auth.uid() or role = 'tutor' or public.is_admin()
  or exists (select 1 from public.bookings b where b.tutor_id = auth.uid() and b.student_id = profiles.id));
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- subjects (read-only for everyone)
create policy subjects_select on public.subjects for select using (true);

-- tutor_profiles
create policy tutor_profiles_select on public.tutor_profiles for select using (
  is_published or tutor_id = auth.uid() or public.is_admin());
create policy tutor_profiles_update_own on public.tutor_profiles for update
  using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

-- tutor_subjects
create policy tutor_subjects_select on public.tutor_subjects for select using (true);
create policy tutor_subjects_write on public.tutor_subjects for all
  using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

-- verifications: tutor reads own, admin reads/updates all (tutors change status ONLY via submit_verification())
create policy verifications_select on public.verifications for select using (tutor_id = auth.uid() or public.is_admin());
create policy verifications_admin_update on public.verifications for update using (public.is_admin()) with check (public.is_admin());

-- documents: private. owner manages own; admin reads all
create policy documents_select on public.documents for select using (tutor_id = auth.uid() or public.is_admin());
create policy documents_insert on public.documents for insert with check (tutor_id = auth.uid());
create policy documents_delete on public.documents for delete using (tutor_id = auth.uid());

-- availability: public read, owner write
create policy availability_select on public.availability_slots for select using (true);
create policy availability_write on public.availability_slots for all
  using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

-- bookings
create policy bookings_select on public.bookings for select using (
  student_id = auth.uid() or tutor_id = auth.uid() or public.is_admin());
create policy bookings_insert on public.bookings for insert with check (
  student_id = auth.uid() and public.auth_role() in ('student','parent')
  and exists (select 1 from public.tutor_profiles tp where tp.tutor_id = bookings.tutor_id and tp.is_published));
create policy bookings_update on public.bookings for update
  using (student_id = auth.uid() or tutor_id = auth.uid())
  with check (student_id = auth.uid() or tutor_id = auth.uid());

-- reviews (public reads go through the public_reviews view)
create policy reviews_select on public.reviews for select using (
  student_id = auth.uid() or tutor_id = auth.uid() or public.is_admin());
create policy reviews_insert on public.reviews for insert with check (
  student_id = auth.uid()
  and exists (select 1 from public.bookings b where b.id = reviews.booking_id
              and b.student_id = auth.uid() and b.tutor_id = reviews.tutor_id and b.status = 'completed'));

-- favorites & notifications
create policy favorites_all on public.favorites for all
  using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy notifications_select on public.notifications for select using (user_id = auth.uid());
create policy notifications_update on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ STORAGE ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp']),
  ('verification-docs', 'verification-docs', false, 5242880, array['application/pdf','image/jpeg','image/png'])
on conflict (id) do nothing;

-- path convention for BOTH buckets: <auth.uid()>/<anything>
create policy avatars_read   on storage.objects for select using (bucket_id = 'avatars');
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy docs_select on storage.objects for select to authenticated
  using (bucket_id = 'verification-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy docs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy docs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);

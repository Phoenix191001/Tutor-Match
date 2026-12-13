-- m_001_tutor_busy_ranges.sql  (Mohsin, add-only migration — schema.sql stays untouched)
-- Why: the slots API must hide times a tutor already has an ACCEPTED lesson at. RLS lets only the
-- two people in a booking read it, so a visitor's request cannot see those rows. This function returns
-- ONLY the busy time ranges (no student, subject or note), for one published tutor, for at most 3 days.

create or replace function public.tutor_busy_ranges(p_tutor uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.starts_at, b.ends_at
    from public.bookings b
    join public.tutor_profiles tp on tp.tutor_id = b.tutor_id and tp.is_published
   where b.tutor_id = p_tutor
     and b.status = 'accepted'
     and b.starts_at < p_to
     and b.ends_at > p_from
     and p_to > p_from
     and p_to - p_from <= interval '3 days'
   order by b.starts_at;
$$;

revoke all on function public.tutor_busy_ranges(uuid, timestamptz, timestamptz) from public;
grant execute on function public.tutor_busy_ranges(uuid, timestamptz, timestamptz) to anon, authenticated, service_role;

-- s_004: super admin. Exactly one account can be super admin; only the super admin can make or
-- remove admins (from /admin/team). Nobody can make themselves super admin from the website:
-- that flag can only be set here, in the Supabase SQL Editor.
-- Run once in Supabase Dashboard -> SQL Editor. Safe to re-run.

alter table public.profiles add column if not exists is_super_admin boolean not null default false;
create unique index if not exists profiles_one_super_admin on public.profiles ((true)) where is_super_admin;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_super_admin);
$$;

-- Replaces the schema.sql version: role changes from the website now need the super admin,
-- and the super-admin flag itself can only change from the SQL editor (auth.uid() is null there).
create or replace function public.protect_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if new.is_super_admin is distinct from old.is_super_admin then
    raise exception 'super admin can only be changed in the SQL editor' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    if not public.is_super_admin() then
      raise exception 'only the super admin can change roles' using errcode = '42501';
    end if;
    if old.is_super_admin then
      raise exception 'the super admin cannot be changed here' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- Super admin only: find users by email or name (emails live in auth.users, which the API cannot read).
create or replace function public.admin_list_users(p_query text default '')
returns table (id uuid, email text, full_name text, role user_role, is_super_admin boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
declare q text := replace(replace(coalesce(trim(p_query), ''), '%', '\%'), '_', '\_');
begin
  if not public.is_super_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, p.is_super_admin, p.created_at
      from public.profiles p
      join auth.users u on u.id = p.id
     where q = '' or u.email ilike '%' || q || '%' or p.full_name ilike '%' || q || '%'
     order by p.is_super_admin desc, (p.role = 'admin') desc, p.created_at desc
     limit 50;
end $$;

-- Super admin only: make someone an admin, or turn an admin back into a student.
create or replace function public.set_admin(p_user uuid, p_make_admin boolean) returns user_role
language plpgsql security definer set search_path = public as $$
declare cur user_role; sup boolean;
begin
  if not public.is_super_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select p.role, p.is_super_admin into cur, sup from public.profiles p where p.id = p_user;
  if not found then raise exception 'user not found' using errcode = 'P0002'; end if;
  if sup then raise exception 'the super admin cannot be changed' using errcode = '42501'; end if;
  if p_make_admin then
    if cur = 'tutor' then raise exception 'tutor accounts cannot be admins' using errcode = '42501'; end if;
    update public.profiles set role = 'admin' where id = p_user;
    return 'admin';
  end if;
  if cur = 'admin' then
    update public.profiles set role = 'student' where id = p_user;
    return 'student';
  end if;
  return cur;
end $$;

revoke all on function public.admin_list_users(text) from public, anon;
revoke all on function public.set_admin(uuid, boolean) from public, anon;
grant execute on function public.admin_list_users(text) to authenticated;
grant execute on function public.set_admin(uuid, boolean) to authenticated;
grant execute on function public.is_super_admin() to authenticated;

-- LAST STEP — make YOUR account the super admin (put your login email in the quotes):
-- update public.profiles set role = 'admin', is_super_admin = true
--  where id = (select id from auth.users where email = 'YOUR-EMAIL-HERE');

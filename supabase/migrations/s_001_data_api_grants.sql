-- s_001_data_api_grants.sql  (Saad, add-only migration — schema.sql stays untouched)
-- Applied to the shared project on 2026-12-10 via the Supabase SQL editor (verified: anon reads subjects, RLS still hides private rows).
-- Why: this Supabase project does not auto-grant table privileges to the Data API roles,
-- so every table returned "permission denied" (42501) even for service_role.
-- Row Level Security (enabled on every table by schema.sql) still decides WHICH rows each user sees;
-- these grants only let the API roles reach the tables at all.

grant usage on schema public to anon, authenticated, service_role;

-- Visitors (not logged in): read-only; RLS policies limit rows.
grant select on all tables in schema public to anon;

-- Logged-in users: read/write; RLS policies limit rows.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Server-side seed script only (never shipped to the browser or Vercel).
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Same rules for tables created later by migrations.
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

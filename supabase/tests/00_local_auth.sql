-- A local stand-in for the pieces of Supabase the migrations depend on.
--
-- This file is for TESTING ONLY and is never applied to a real project: there,
-- Supabase owns the auth schema and defines auth.uid() itself. It exists so the
-- migrations can run unmodified against a plain PostgreSQL, which is what lets
-- the policies be attacked in CI without a cloud account, a card, or a shared
-- database that tests could corrupt.
--
-- auth.uid() is copied from Supabase's own definition rather than paraphrased.
-- The empty case is handled BEFORE the cast so an anonymous request returns
-- null instead of raising an error.
create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key,
  email text unique
);

create or replace function auth.uid() returns uuid language sql stable as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
$$;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;

grant usage on schema public, auth to anon, authenticated;

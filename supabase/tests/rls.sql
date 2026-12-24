-- Does the database stop one patient reading another's row?
--
-- These run against a real PostgreSQL, as the `authenticated` role, with the
-- same auth.uid() the policies use in production. They are adversarial on
-- purpose: each one is an attack that must fail, not a feature that must work.
--
-- Run with ON_ERROR_STOP=1; any raised exception fails the build.
\set ON_ERROR_STOP on
-- Expects 00_local_auth.sql and then the migrations to have been applied.

grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.profiles to anon;

-- A and B each have an account and a profile. C has an account but NO profile:
-- C is what makes the account-takeover test meaningful, because rewriting a
-- row's id to B would be stopped by the primary key before any policy is
-- consulted, which would pass for the wrong reason.
delete from public.profiles;
delete from auth.users;
insert into auth.users values
  ('11111111-1111-1111-1111-111111111111','a@example.test'),
  ('22222222-2222-2222-2222-222222222222','b@example.test'),
  ('33333333-3333-3333-3333-333333333333','c@example.test');
insert into public.profiles (id, display_name, language) values
  ('11111111-1111-1111-1111-111111111111','Patient A','hi'),
  ('22222222-2222-2222-2222-222222222222','Patient B','mr');

create or replace function pg_temp.become(who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when who is null then '' else '{"sub":"'||who||'"}' end, true);
end $$;

create or replace function pg_temp.fail(msg text) returns void language plpgsql as $$
begin raise exception 'RLS TEST FAILED: %', msg; end $$;

do $$
declare
  a uuid := '11111111-1111-1111-1111-111111111111';
  b uuid := '22222222-2222-2222-2222-222222222222';
  c uuid := '33333333-3333-3333-3333-333333333333';
  n int;
  took boolean;
begin
  set local role authenticated;
  perform pg_temp.become(a::text);

  select count(*) into n from public.profiles;
  if n <> 1 then perform pg_temp.fail(format('A can see %s profiles, expected only their own', n)); end if;

  select count(*) into n from public.profiles where id = b;
  if n <> 0 then perform pg_temp.fail('A can read B''s profile'); end if;

  update public.profiles set display_name = 'HACKED' where id = b;
  get diagnostics n = row_count;
  if n <> 0 then perform pg_temp.fail('A can modify B''s profile'); end if;

  delete from public.profiles where id = b;
  get diagnostics n = row_count;
  if n <> 0 then perform pg_temp.fail('A can delete B''s profile'); end if;

  -- Account takeover: move one's own row onto an account that has none.
  took := true;
  begin
    update public.profiles set id = c where id = a;
  exception when others then took := false;
  end;
  if took then perform pg_temp.fail('A can move their row onto another account'); end if;

  -- Creating a row that belongs to somebody else.
  took := true;
  begin
    insert into public.profiles (id) values (c);
  exception when others then took := false;
  end;
  if took then perform pg_temp.fail('A can create a profile owned by another account'); end if;

  -- An anonymous visitor must see nothing at all.
  set local role anon;
  perform pg_temp.become(null);
  select count(*) into n from public.profiles;
  if n <> 0 then perform pg_temp.fail(format('an anonymous visitor can read %s profiles', n)); end if;

  reset role;
  if (select count(*) from public.profiles where id = b and display_name = 'Patient B') <> 1 then
    perform pg_temp.fail('B''s profile did not survive the attacks intact');
  end if;

  raise notice 'All row-level security tests passed: 8 attacks refused.';
end $$;

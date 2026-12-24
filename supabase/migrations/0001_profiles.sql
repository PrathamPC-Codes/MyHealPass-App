-- Accounts: the only table milestone A2 adds.
--
-- What is deliberately NOT here is the point of the design. No report, no
-- summary, no diagnosis, no symptom, nothing a doctor would recognise as
-- health information (docs/ARCHITECTURE.md section 3). A row here says that
-- somebody has an account and what language they read in. If this table leaked
-- in full it would be an embarrassment, not a medical disclosure.
--
-- The email address is not copied here either. Supabase Auth already holds it
-- in auth.users, and a second copy is a second thing to keep correct and a
-- second thing to leak.

create table if not exists public.profiles (
  -- The same id as the account it belongs to. Not a separate key: a profile
  -- with no account is meaningless, and ON DELETE CASCADE is what makes
  -- "delete my account" actually delete this row rather than orphan it.
  id uuid primary key references auth.users (id) on delete cascade,

  -- What the person wants to be called. Optional: a patient who has not
  -- chosen one is not a broken record, and we never require a legal name.
  display_name text check (display_name is null or length(trim(display_name)) between 1 and 80),

  -- Which language to write to them in. Constrained to what the app actually
  -- serves, so a bad value fails here rather than rendering a broken page.
  language text not null default 'en' check (language in ('en', 'hi', 'mr')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Without this line every policy below is decoration: the table would be
-- readable by anyone the API lets in.
alter table public.profiles enable row level security;

-- One rule, four times, because PostgreSQL needs it stated per operation:
-- you may touch your own row and no other.
create policy "read own profile"
  on public.profiles for select
  using ((select auth.uid()) = id);

create policy "create own profile"
  on public.profiles for insert
  with check ((select auth.uid()) = id);

-- USING says which rows may be updated; WITH CHECK says what they may be
-- updated TO. PostgreSQL reuses USING as the check when WITH CHECK is absent,
-- so this one is written out rather than strictly required — tested both ways
-- against a real server, and an attempt to rewrite one's own id to another
-- account is refused either way.
--
-- It is stated anyway because the two are only interchangeable while they
-- happen to be identical. The day a row becomes readable under conditions it
-- must not be writable under, the implicit version silently permits the write.
-- Writing it now means that day is a deliberate edit, not an oversight.
create policy "update own profile"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "delete own profile"
  on public.profiles for delete
  using ((select auth.uid()) = id);

-- updated_at must not be something the client is trusted to set honestly.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
-- A SECURITY DEFINER function with a loose search_path can be hijacked by a
-- caller who creates their own now() earlier in the path. Pinned here.
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

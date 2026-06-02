-- Orbit — initial schema: profiles + scores, with Row Level Security.
--
-- Idempotent: safe to re-run (CREATE TABLE/INDEX IF NOT EXISTS, DROP POLICY
-- IF EXISTS before each CREATE POLICY).
--
-- Security model in brief:
--   * RLS restricts which ROWS a role can touch.
--   * Column-level GRANTs restrict which COLUMNS a role can write — this is how
--     `is_pro` and `stripe_customer_id` are locked to the service_role.
--   * The service_role (used by the Stripe webhook + the server-side admin
--     client) bypasses RLS and keeps full privileges.

-- =============================================================================
-- Tables
-- =============================================================================

create table if not exists public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  username           text unique not null,
  is_pro             boolean not null default false,
  stripe_customer_id text,
  created_at         timestamptz not null default now()
);

create table if not exists public.scores (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  score      int not null check (score >= 0 and score <= 1000000),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Indexes (leaderboard query paths)
-- =============================================================================

-- Global top scores.
create index if not exists scores_score_desc_idx
  on public.scores (score desc);

-- Time-windowed leaderboards (e.g. "today's top"), tie-broken by score.
create index if not exists scores_created_at_score_desc_idx
  on public.scores (created_at desc, score desc);

-- A single user's best/recent scores.
create index if not exists scores_user_id_score_desc_idx
  on public.scores (user_id, score desc);

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.scores   enable row level security;

-- ---- profiles ----------------------------------------------------------------

-- SELECT: public read (the leaderboard needs username + is_pro).
drop policy if exists profiles_select_public on public.profiles;
create policy profiles_select_public
  on public.profiles
  for select
  using (true);

-- INSERT: a user may insert only their own row.
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

-- UPDATE: a user may update only their own row. WHICH columns they may change
-- is enforced by the column GRANTs below (username only).
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---- scores ------------------------------------------------------------------

-- SELECT: public read.
drop policy if exists scores_select_public on public.scores;
create policy scores_select_public
  on public.scores
  for select
  using (true);

-- No INSERT/UPDATE/DELETE policies: with RLS enabled and no permissive policy,
-- anon/authenticated are denied those operations entirely. Scores are written
-- server-side with the service_role admin client (which bypasses RLS).

-- =============================================================================
-- Column-level privileges (the is_pro / stripe_customer_id lock)
-- =============================================================================
-- Supabase grants ALL on new public tables to anon/authenticated by default.
-- We revoke that and grant back only the minimum each client role needs.

-- ---- profiles ----
revoke all on public.profiles from anon, authenticated;

-- Read everything EXCEPT stripe_customer_id (not public; service_role only).
grant select (id, username, is_pro, created_at)
  on public.profiles to anon, authenticated;

-- On insert a user may set only id + username; is_pro/stripe_customer_id/
-- created_at fall back to their column defaults. This blocks setting
-- is_pro = true at insert time.
grant insert (id, username) on public.profiles to authenticated;

-- On update a user may change only username. Any statement that touches is_pro
-- or stripe_customer_id (even to the same value) is rejected with
-- "permission denied for column".
grant update (username) on public.profiles to authenticated;

-- ---- scores ----
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;

-- ---- service_role keeps full access on both tables (explicit + bypasses RLS) ----
grant all on public.profiles to service_role;
grant all on public.scores   to service_role;

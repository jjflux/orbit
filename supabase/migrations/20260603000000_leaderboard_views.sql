-- Orbit leaderboard views: best-score-per-player rankings.
--
-- ⚠ RUN THIS MIGRATION before /leaderboard will work — it creates the views the
-- page reads from.
--
-- "This week" is defined as the ISO week starting Monday 00:00:00 UTC:
--     date_trunc('week', now() at time zone 'utc') at time zone 'utc'
--   * now() at time zone 'utc'  -> current UTC wall-clock (timestamp)
--   * date_trunc('week', ...)   -> Monday 00:00 of that week (Postgres weeks
--                                  start on Monday)
--   * ... at time zone 'utc'    -> pins that Monday-midnight back to a timestamptz
-- The boundary is recomputed on every query, so the weekly board rolls over
-- automatically at Monday 00:00 UTC. A score's membership is decided purely by
-- its created_at, independent of the viewer's local timezone.
--
-- Both views are SECURITY INVOKER, so the querying role's RLS/grants apply.
-- profiles + scores both have public SELECT, so anonymous (logged-out) visitors
-- can read the leaderboard. Each row is one player (their MAX score), ranked
-- desc with user_id as a stable tiebreaker for deterministic pagination.
--
-- Efficiency:
--   * all-time best-per-user uses scores_user_id_score_desc_idx (user_id, score
--     desc) for the per-user max.
--   * weekly first narrows by created_at via scores_created_at_score_desc_idx,
--     then aggregates by user_id.

-- All-time: one row per player, ranked by their best score ever.
create or replace view public.leaderboard_alltime
with (security_invoker = true) as
  select
    row_number() over (order by b.best desc, b.user_id) as rank,
    b.user_id,
    p.username,
    p.is_pro,
    b.best as score
  from (
    select s.user_id, max(s.score) as best
    from public.scores s
    group by s.user_id
  ) b
  join public.profiles p on p.id = b.user_id;

-- This week: same shape, restricted to scores from the current Monday-00:00-UTC week.
create or replace view public.leaderboard_weekly
with (security_invoker = true) as
  select
    row_number() over (order by b.best desc, b.user_id) as rank,
    b.user_id,
    p.username,
    p.is_pro,
    b.best as score
  from (
    select s.user_id, max(s.score) as best
    from public.scores s
    where s.created_at >= date_trunc('week', now() at time zone 'utc') at time zone 'utc'
    group by s.user_id
  ) b
  join public.profiles p on p.id = b.user_id;

-- Public read access for the leaderboard.
grant select on public.leaderboard_alltime to anon, authenticated;
grant select on public.leaderboard_weekly  to anon, authenticated;

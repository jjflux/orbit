-- Orbit: per-user cosmetic skin preference (FREE for everyone).
--
-- ⚠ RUN THIS MIGRATION before skin-saving works. Until it's applied, players
-- fall back to the Default skin and saving a skin is a no-op.
--
-- selected_skin is an ordinary user preference (like username): user-writable
-- via the existing profiles self-update RLS policy plus a column grant. Valid
-- skin ids live in the app (lib/game/skins.ts) and are validated server-side,
-- so the column is intentionally free text (no CHECK constraint) — adding a new
-- skin never requires another migration.

alter table public.profiles
  add column if not exists selected_skin text not null default 'default';

-- Mirror the username column grants: signed-in users may read and change their
-- own preference. RLS still scopes writes to their own row.
grant select (selected_skin) on public.profiles to authenticated;
grant update (selected_skin) on public.profiles to authenticated;

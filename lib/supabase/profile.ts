import "server-only";
import { createClient } from "./server";

/**
 * Profiles helper. The `profiles` table is created in a later phase, so every
 * function here must degrade gracefully when the table doesn't exist yet — the
 * app should never crash just because the schema isn't in place.
 */

export type Profile = {
  id: string;
  username: string | null;
  is_pro: boolean;
  created_at: string;
};

// Columns clients are allowed to read. `stripe_customer_id` is intentionally
// excluded — it's granted to the service_role only (see the schema migration),
// so selecting "*" with the anon/auth key would be denied.
const PROFILE_COLUMNS = "id, username, is_pro, created_at";

// Postgres error codes we care about.
const UNDEFINED_TABLE = "42P01";
const UNIQUE_VIOLATION = "23505";

export type ProfileResult = {
  profile?: Profile;
  /**
   * - `username_taken`: the chosen display name is already in use.
   * - `no_user`: no authenticated session.
   * - `no_table`: the profiles table doesn't exist yet (treated as a no-op).
   * - `unknown`: unexpected error.
   */
  error?: "username_taken" | "no_user" | "no_table" | "unknown";
};

/**
 * Ensure a profile row exists for the current user. Idempotent and race-safe:
 * if two requests insert concurrently, the loser of the id-unique race simply
 * re-reads the winning row. A username-unique violation is surfaced distinctly
 * so the caller can ask the user to choose another name.
 */
export async function getOrCreateProfile(): Promise<ProfileResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "no_user" };

  // Already have one?
  const existing = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();

  if (existing.error) {
    if (existing.error.code === UNDEFINED_TABLE) return { error: "no_table" };
    return { error: "unknown" };
  }
  if (existing.data) return { profile: existing.data as Profile };

  const username =
    (user.user_metadata?.username as string | undefined)?.trim() || null;

  // Insert only id + username; is_pro / stripe_customer_id / created_at use
  // their column defaults. Clients are not granted write access to those
  // columns (the is_pro lock), so naming them here would be denied.
  const inserted = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      username,
    })
    .select(PROFILE_COLUMNS)
    .single();

  if (inserted.error) {
    if (inserted.error.code === UNDEFINED_TABLE) return { error: "no_table" };

    if (inserted.error.code === UNIQUE_VIOLATION) {
      // Could be a race on the id PK (another request created our row) or a
      // collision on the username. Re-read by id to tell them apart.
      const raced = await supabase
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", user.id)
        .maybeSingle();
      if (raced.data) return { profile: raced.data as Profile };
      return { error: "username_taken" };
    }

    return { error: "unknown" };
  }

  return { profile: inserted.data as Profile };
}

/**
 * Best-effort uniqueness pre-check used at signup to give a friendly error
 * before creating the auth user. Returns false if the table is missing or the
 * query fails, so it never blocks signup on infrastructure issues — the
 * database unique constraint remains the real source of truth.
 */
export async function isUsernameTaken(username: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (error) return false;
  return !!data;
}

/** Read the current user's profile, or null if missing / table absent. */
export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();

  if (error) return null;
  return (data as Profile) ?? null;
}

/**
 * Read the current user's selected skin id, or null if not signed in / not set.
 * Deliberately isolated from PROFILE_COLUMNS so a missing selected_skin column
 * (migration not yet run) degrades to null (-> Default skin) instead of
 * breaking profile creation.
 */
export async function getSelectedSkinId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("selected_skin")
    .eq("id", user.id)
    .maybeSingle();

  if (error) return null;
  return (data?.selected_skin as string | undefined) ?? null;
}

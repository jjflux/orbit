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
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (existing.error) {
    if (existing.error.code === UNDEFINED_TABLE) return { error: "no_table" };
    return { error: "unknown" };
  }
  if (existing.data) return { profile: existing.data as Profile };

  const username =
    (user.user_metadata?.username as string | undefined)?.trim() || null;

  const inserted = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      username,
      is_pro: false,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (inserted.error) {
    if (inserted.error.code === UNDEFINED_TABLE) return { error: "no_table" };

    if (inserted.error.code === UNIQUE_VIOLATION) {
      // Could be a race on the id PK (another request created our row) or a
      // collision on the username. Re-read by id to tell them apart.
      const raced = await supabase
        .from("profiles")
        .select("*")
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
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) return null;
  return (data as Profile) ?? null;
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SettingsState = { error?: string; message?: string } | undefined;

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

/**
 * Change the signed-in user's display name. Validated, uniqueness-enforced (DB
 * unique constraint), and written via the user's OWN row using the profiles
 * self-update RLS policy + the username column grant. Because the leaderboard
 * views join profiles.username live, the new name propagates there immediately.
 */
export async function updateUsername(
  _prev: SettingsState,
  formData: FormData
): Promise<SettingsState> {
  const username = String(formData.get("username") ?? "").trim();

  if (!username) return { error: "Display name is required." };
  if (!USERNAME_RE.test(username)) {
    return {
      error:
        "Display name must be 3–20 characters: letters, numbers, or underscores.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  // Update the profile row (RLS: own row only; column grant: username only).
  const { error } = await supabase
    .from("profiles")
    .update({ username })
    .eq("id", user.id);

  if (error) {
    // 23505 = unique_violation on the username constraint.
    if (error.code === "23505") {
      return { error: "That display name is taken — please pick another." };
    }
    return { error: "Could not update display name." };
  }

  // Keep auth metadata in sync so the nav (which reads user_metadata) updates.
  await supabase.auth.updateUser({ data: { username } });

  // Refresh nav + leaderboard + anywhere the name shows.
  revalidatePath("/", "layout");

  return { message: "Display name updated." };
}

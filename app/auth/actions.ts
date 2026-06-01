"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrCreateProfile, isUsernameTaken } from "@/lib/supabase/profile";

export type AuthState = { error?: string; message?: string } | undefined;

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

/** Email + password sign-in. */
export async function login(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Email and password are required." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  await getOrCreateProfile();
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/** Passwordless magic-link sign-in. */
export async function loginWithMagicLink(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email to get a magic link." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback?next=/dashboard` },
  });
  if (error) return { error: error.message };

  return { message: "Check your email for a magic link to sign in." };
}

/** Email + password sign-up with a required, unique display name. */
export async function signup(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const username = String(formData.get("username") ?? "").trim();

  if (!email || !password) return { error: "Email and password are required." };
  if (password.length < 8)
    return { error: "Password must be at least 8 characters." };
  if (!username) return { error: "A display name is required." };
  if (!USERNAME_RE.test(username))
    return {
      error:
        "Display name must be 3–20 characters: letters, numbers, or underscores.",
    };

  const supabase = await createClient();

  // Friendly pre-check (best-effort). The DB unique constraint is the real guard.
  if (await isUsernameTaken(username))
    return { error: "That display name is taken — please pick another." };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username },
      emailRedirectTo: `${siteUrl()}/auth/callback?next=/dashboard`,
    },
  });
  if (error) return { error: error.message };

  // If email confirmation is disabled, we get a session immediately — create
  // the profile now and head to the dashboard.
  if (data.session) {
    const result = await getOrCreateProfile();
    if (result.error === "username_taken")
      return { error: "That display name is taken — please pick another." };
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }

  // Otherwise the user must confirm via email; the profile is created on the
  // first authenticated callback.
  return {
    message: "Almost there — check your email to confirm your account.",
  };
}

/** Request a password-reset email. */
export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/callback?next=/reset/update`,
  });
  if (error) return { error: error.message };

  // Don't reveal whether the email exists.
  return { message: "If that email has an account, a reset link is on its way." };
}

/** Set a new password (used after following the reset link). */
export async function updatePassword(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8)
    return { error: "Password must be at least 8 characters." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/** Sign out and return to the login page. */
export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

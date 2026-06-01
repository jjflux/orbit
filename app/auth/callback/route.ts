import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getOrCreateProfile } from "@/lib/supabase/profile";

/**
 * Single entry point for email-based auth links: magic link, signup
 * confirmation, and password recovery. Supports both the PKCE `code` flow and
 * the `token_hash` OTP flow, then ensures a profile exists before redirecting.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = sanitizeNext(searchParams.get("next"));

  const supabase = await createClient();
  let ok = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    ok = !error;
  }

  if (!ok) {
    return NextResponse.redirect(
      `${baseUrl(request, origin)}/login?error=auth`
    );
  }

  // First authenticated touch — make sure the profile exists.
  await getOrCreateProfile();
  return NextResponse.redirect(`${baseUrl(request, origin)}${next}`);
}

/** Only allow same-site relative redirects. */
function sanitizeNext(next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/dashboard";
}

/**
 * Build the redirect origin, honoring the load-balancer forwarded host on
 * Vercel so we don't bounce users to an internal URL.
 */
function baseUrl(request: Request, origin: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";
  if (!isLocal && forwardedHost) return `https://${forwardedHost}`;
  return origin;
}

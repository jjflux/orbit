import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getOrCreateProfile } from "@/lib/supabase/profile";
import { validateScoreSubmission } from "@/lib/scores";
import { scoreRateLimiter } from "@/lib/rate-limit";

// Uses the service-role admin client, so it must run on the Node runtime.
export const runtime = "nodejs";

export async function POST(request: Request) {
  // 1. Require an authenticated user (read from the session, server-side).
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 3. Rate-limit per user (every authenticated attempt counts).
  const rl = await scoreRateLimiter.limit(`scores:${user.id}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions — slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) },
      }
    );
  }

  // 2 + 4. Parse, validate, and plausibility-check the payload.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = validateScoreSubmission(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  // Ensure the profile row exists so the scores.user_id FK is satisfied.
  // Idempotent; normally already created at login.
  await getOrCreateProfile();

  // 5. Insert with the SERVICE_ROLE admin client (RLS blocks client inserts).
  //    user_id comes from the SESSION, never from the request body.
  const admin = createAdminClient();

  // Previous best (before insert) so we can report whether this is a new best.
  const { data: prev } = await admin
    .from("scores")
    .select("score")
    .eq("user_id", user.id)
    .order("score", { ascending: false })
    .limit(1)
    .maybeSingle();
  const previousBest: number | null = prev?.score ?? null;

  const { data: inserted, error: insertError } = await admin
    .from("scores")
    .insert({ user_id: user.id, score: result.score })
    .select("id, score, created_at")
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: "Could not save score" },
      { status: 500 }
    );
  }

  // 6. Return the inserted score and the user's new best.
  const isBest = previousBest === null || result.score > previousBest;
  const best = isBest ? result.score : previousBest;

  return NextResponse.json({ score: inserted, best, isBest }, { status: 201 });
}

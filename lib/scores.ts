/**
 * Pure score-submission validation. No I/O, so it's trivially unit-testable and
 * shared between the API route and tests.
 */

/** Hard ceiling — matches the DB CHECK constraint on scores.score. */
export const MAX_SCORE = 1_000_000;

/**
 * Plausibility guard (lenient). When the client reports a run duration, the
 * score may not exceed GRACE + RATE * durationSeconds. RATE is set far above
 * what a real run can produce (each orb is only 10 pts), so legitimate runs are
 * never rejected — this only catches "huge score, tiny duration" fabrications.
 *
 * NOTE: durationSeconds is client-supplied and therefore untrusted; a cheater
 * can always claim a longer duration to widen the allowance. The absolute
 * MAX_SCORE ceiling is the real guard. True anti-cheat would require
 * server-authoritative gameplay, which is out of scope here.
 */
export const PLAUSIBILITY_GRACE = 500;
export const PLAUSIBILITY_RATE = 250; // points per second

export type ScoreSubmission = {
  score: number;
  durationSeconds: number | null;
};

export type ValidationResult =
  | ({ ok: true } & ScoreSubmission)
  | { ok: false; status: number; error: string };

export function validateScoreSubmission(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null) {
    return { ok: false, status: 400, error: "Request body must be an object" };
  }

  const rec = body as Record<string, unknown>;
  const score = rec.score;

  if (typeof score !== "number" || !Number.isFinite(score)) {
    return { ok: false, status: 400, error: "score must be a finite number" };
  }
  if (!Number.isInteger(score)) {
    return { ok: false, status: 400, error: "score must be an integer" };
  }
  if (score < 0) {
    return { ok: false, status: 400, error: "score must be non-negative" };
  }
  if (score > MAX_SCORE) {
    return {
      ok: false,
      status: 400,
      error: `score exceeds the maximum of ${MAX_SCORE}`,
    };
  }

  // Optional run duration for the plausibility guard.
  let durationSeconds: number | null = null;
  const d = rec.durationSeconds;
  if (d !== undefined && d !== null) {
    if (typeof d !== "number" || !Number.isFinite(d) || d < 0) {
      return {
        ok: false,
        status: 400,
        error: "durationSeconds must be a non-negative number",
      };
    }
    durationSeconds = d;
  }

  if (durationSeconds !== null) {
    const allowed = PLAUSIBILITY_GRACE + PLAUSIBILITY_RATE * durationSeconds;
    if (score > allowed) {
      return {
        ok: false,
        status: 422,
        error: "score is implausible for the reported duration",
      };
    }
  }

  return { ok: true, score, durationSeconds };
}

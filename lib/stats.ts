/** Pure stats helpers for the dashboard — no I/O, so they're easy to test. */

export interface Run {
  score: number;
  created_at: string;
}

export interface PlayerStats {
  gamesPlayed: number;
  /** Mean score, rounded to the nearest integer. */
  averageScore: number;
  bestScore: number;
  bestStreak: number;
}

/**
 * Best streak = the length (in games) of the longest run of consecutive games,
 * in chronological order, where each game's score is STRICTLY greater than the
 * immediately preceding game's score.
 *
 *   - A single game counts as a streak of 1.
 *   - An equal or lower score breaks the streak.
 *   - Empty history -> 0.
 *
 * `runsChrono` MUST be ordered oldest -> newest.
 */
export function computeStats(runsChrono: Run[]): PlayerStats {
  const n = runsChrono.length;
  if (n === 0) {
    return { gamesPlayed: 0, averageScore: 0, bestScore: 0, bestStreak: 0 };
  }

  let sum = 0;
  let best = 0;
  let bestStreak = 1;
  let current = 1;

  for (let i = 0; i < n; i++) {
    const s = runsChrono[i].score;
    sum += s;
    if (s > best) best = s;
    if (i > 0) {
      if (s > runsChrono[i - 1].score) {
        current += 1;
        if (current > bestStreak) bestStreak = current;
      } else {
        current = 1;
      }
    }
  }

  return {
    gamesPlayed: n,
    averageScore: Math.round(sum / n),
    bestScore: best,
    bestStreak,
  };
}

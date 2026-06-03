import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Leaderboard data access. Reads the `leaderboard_alltime` / `leaderboard_weekly`
 * Postgres views (see supabase/migrations/20260603000000_leaderboard_views.sql),
 * which already do best-score-per-player aggregation + ranking. That keeps these
 * helpers to simple paginated selects and a single-user rank lookup.
 *
 * "This week" is defined in the view as the ISO week starting Monday 00:00 UTC,
 * decided by each score's created_at (viewer-timezone independent).
 */

export type LeaderboardTab = "all-time" | "this-week";

export const VIEW_BY_TAB: Record<LeaderboardTab, string> = {
  "all-time": "leaderboard_alltime",
  "this-week": "leaderboard_weekly",
};

/** Size of the initial "top N" page, and of each subsequent "load more". */
export const TOP_N = 100;
export const PAGE_SIZE = 50;

export interface LeaderboardRow {
  rank: number;
  user_id: string;
  username: string | null;
  is_pro: boolean;
  score: number;
}

export interface UserEntry {
  rank: number;
  score: number;
}

/**
 * Fetch a page of ranked rows [from, to] inclusive (0-based), ordered by rank.
 */
export async function fetchLeaderboardPage(
  supabase: SupabaseClient,
  tab: LeaderboardTab,
  from: number,
  to: number
): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase
    .from(VIEW_BY_TAB[tab])
    .select("rank, user_id, username, is_pro, score")
    .order("rank", { ascending: true })
    .range(from, to);

  if (error) throw error;
  return (data ?? []) as LeaderboardRow[];
}

/**
 * Look up a single player's rank + best score for the tab, or null if they have
 * no qualifying scores. Returns the true global rank even when the player is far
 * outside the loaded page.
 */
export async function fetchUserEntry(
  supabase: SupabaseClient,
  tab: LeaderboardTab,
  userId: string
): Promise<UserEntry | null> {
  const { data, error } = await supabase
    .from(VIEW_BY_TAB[tab])
    .select("rank, score")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return (data as UserEntry | null) ?? null;
}

/** Format a score with thousands separators, e.g. 8210 -> "8,210". */
export function formatScore(score: number): string {
  return score.toLocaleString("en-US");
}

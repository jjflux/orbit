import Nav from "@/components/Nav";
import LeaderboardClient from "@/components/leaderboard/LeaderboardClient";
import { createClient } from "@/lib/supabase/server";
import {
  TOP_N,
  fetchLeaderboardPage,
  fetchUserEntry,
  type LeaderboardRow,
  type UserEntry,
} from "@/lib/leaderboard";

export const metadata = { title: "Leaderboard · Orbit" };

// Public page — viewable logged out. Reads the session only to highlight the
// current player and pin their rank when they're outside the loaded list.
export default async function LeaderboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Server-render the initial "All-Time" page for a fast first paint; the
  // "This Week" tab and any "Load more" pages are fetched client-side.
  let initialRows: LeaderboardRow[] = [];
  let initialUserEntry: UserEntry | null = null;
  let available = true;

  try {
    initialRows = await fetchLeaderboardPage(supabase, "all-time", 0, TOP_N - 1);
    if (user) {
      initialUserEntry = await fetchUserEntry(supabase, "all-time", user.id);
    }
  } catch {
    // Most likely the leaderboard views don't exist yet (migration not run).
    available = false;
  }

  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight">
          <span className="text-neon-cyan glow-cyan">Leaderboard</span>
        </h1>
        <p className="mt-2 text-sm text-muted">
          Best score per player. This Week resets every Monday 00:00 UTC.
        </p>

        <div className="mt-8">
          <LeaderboardClient
            currentUserId={user?.id ?? null}
            initialTab="all-time"
            initialRows={initialRows}
            initialUserEntry={initialUserEntry}
            available={available}
          />
        </div>
      </main>
    </>
  );
}

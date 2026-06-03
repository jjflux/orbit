import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatScore } from "@/lib/leaderboard";
import { computeStats, type Run } from "@/lib/stats";
import ScoreChart, {
  type ScorePoint,
} from "@/components/dashboard/ScoreChart";

export const metadata = { title: "Stats · Orbit" };

// Free for any logged-in user — no Pro gate.
export default async function StatsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // All of the user's runs, oldest -> newest. The user_id filter uses
  // scores_user_id_score_desc_idx; ordering by created_at is a small per-user
  // sort. (If a single player ever logs huge volumes, move the aggregates to a
  // SQL RPC — for now in-app computation over their own rows is efficient.)
  const { data } = await supabase
    .from("scores")
    .select("score, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  const runs = (data ?? []) as Run[];
  const stats = computeStats(runs);
  const chartData: ScorePoint[] = runs.map((r, i) => ({
    game: i + 1,
    score: r.score,
    date: new Date(r.created_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  }));

  if (runs.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] py-20 text-center">
        <p className="text-lg font-semibold">No runs yet — go play!</p>
        <p className="mt-2 text-sm text-muted">
          Your stats and score chart will appear here.
        </p>
        <Link
          href="/play"
          className="mt-6 inline-block rounded-full border border-neon-cyan/60 px-6 py-2.5 text-sm font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10"
        >
          Play now
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold tracking-tight">Your stats</h1>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Games" value={stats.gamesPlayed.toLocaleString("en-US")} />
        <Stat label="Average" value={formatScore(stats.averageScore)} />
        <Stat label="Best" value={formatScore(stats.bestScore)} />
        <Stat label="Best streak" value={`${stats.bestStreak}`} />
      </div>

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Score over time
        </h2>
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
          <ScoreChart data={chartData} />
        </div>
        <p className="mt-2 text-xs text-muted">
          Best streak = longest run of consecutive games where each score beat
          the one before.
        </p>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">
        {label}
      </p>
      <p className="mt-2 font-mono text-2xl font-bold text-foreground">
        {value}
      </p>
    </div>
  );
}

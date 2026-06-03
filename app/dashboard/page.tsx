import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchUserEntry, formatScore } from "@/lib/leaderboard";

export const metadata = { title: "Dashboard · Orbit" };

const QUICK_LINKS = [
  { href: "/play", label: "Play", hint: "Start a run" },
  { href: "/leaderboard", label: "Leaderboard", hint: "Global rankings" },
  { href: "/dashboard/stats", label: "Stats", hint: "Your trends" },
  { href: "/dashboard/settings", label: "Settings", hint: "Display name" },
];

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const displayName =
    (user.user_metadata?.username as string | undefined) ?? user.email;

  // Best score — uses scores_user_id_score_desc_idx (user_id, score desc).
  const { data: bestRow } = await supabase
    .from("scores")
    .select("score")
    .eq("user_id", user.id)
    .order("score", { ascending: false })
    .limit(1)
    .maybeSingle();
  const bestScore: number | null = bestRow?.score ?? null;

  // Last ~10 runs.
  const { data: recent } = await supabase
    .from("scores")
    .select("id, score, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);
  const recentRuns = (recent ?? []) as {
    id: number;
    score: number;
    created_at: string;
  }[];

  // Global rank (best-effort; needs the leaderboard view migration).
  let rank: number | null = null;
  try {
    const entry = await fetchUserEntry(supabase, "all-time", user.id);
    rank = entry?.rank ?? null;
  } catch {
    rank = null;
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome,{" "}
          <span className="text-neon-cyan glow-cyan">{displayName}</span>
        </h1>
      </header>

      {/* Headline stats */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard
          label="Best score"
          value={bestScore !== null ? formatScore(bestScore) : "—"}
        />
        <StatCard
          label="Global rank"
          value={rank !== null ? `#${rank}` : "—"}
        />
      </div>

      {/* Quick links */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Jump to
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {QUICK_LINKS.map((q) => (
            <Link
              key={q.href}
              href={q.href}
              className="rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-colors hover:border-neon-cyan/50 hover:bg-neon-cyan/5"
            >
              <span className="block font-semibold text-foreground">
                {q.label}
              </span>
              <span className="mt-0.5 block text-xs text-muted">{q.hint}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent runs */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Recent runs
        </h2>
        {recentRuns.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center">
            <p className="text-sm text-muted">No runs yet — go play!</p>
            <Link
              href="/play"
              className="mt-4 inline-block rounded-full border border-neon-cyan/60 px-5 py-2 text-sm font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10"
            >
              Play now
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-white/5 rounded-xl border border-white/10 bg-white/[0.02]">
            {recentRuns.map((run) => (
              <li
                key={run.id}
                className="flex items-center justify-between px-4 py-3"
              >
                <span className="text-sm text-muted">
                  {formatWhen(run.created_at)}
                </span>
                <span className="font-mono font-semibold">
                  {formatScore(run.score)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">
        {label}
      </p>
      <p className="mt-2 font-mono text-3xl font-bold text-foreground">
        {value}
      </p>
    </div>
  );
}

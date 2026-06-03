"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  PAGE_SIZE,
  TOP_N,
  fetchLeaderboardPage,
  fetchUserEntry,
  formatScore,
  type LeaderboardRow,
  type LeaderboardTab,
  type UserEntry,
} from "@/lib/leaderboard";
import ProBadge from "./ProBadge";

interface TabState {
  rows: LeaderboardRow[];
  userEntry: UserEntry | null;
  hasMore: boolean;
  loaded: boolean;
  loading: boolean;
  failed: boolean;
}

function emptyTab(): TabState {
  return {
    rows: [],
    userEntry: null,
    hasMore: false,
    loaded: false,
    loading: false,
    failed: false,
  };
}

const TABS: { id: LeaderboardTab; label: string }[] = [
  { id: "all-time", label: "All-Time" },
  { id: "this-week", label: "This Week" },
];

export interface LeaderboardClientProps {
  currentUserId: string | null;
  initialTab: LeaderboardTab;
  initialRows: LeaderboardRow[];
  initialUserEntry: UserEntry | null;
  /** False when the views aren't available yet (migration not run). */
  available: boolean;
}

export default function LeaderboardClient({
  currentUserId,
  initialTab,
  initialRows,
  initialUserEntry,
  available,
}: LeaderboardClientProps) {
  const supabase = useMemo(() => createClient(), []);

  const [tab, setTab] = useState<LeaderboardTab>(initialTab);
  const [tabs, setTabs] = useState<Record<LeaderboardTab, TabState>>(() => {
    const base: Record<LeaderboardTab, TabState> = {
      "all-time": emptyTab(),
      "this-week": emptyTab(),
    };
    base[initialTab] = {
      rows: initialRows,
      userEntry: initialUserEntry,
      hasMore: available && initialRows.length === TOP_N,
      loaded: true,
      loading: false,
      failed: !available,
    };
    return base;
  });

  const patch = useCallback((id: LeaderboardTab, next: Partial<TabState>) => {
    setTabs((prev) => ({ ...prev, [id]: { ...prev[id], ...next } }));
  }, []);

  // Load a tab's first page on demand (when it's first activated).
  const loadTab = useCallback(
    async (id: LeaderboardTab) => {
      patch(id, { loading: true, failed: false });
      try {
        const [rows, userEntry] = await Promise.all([
          fetchLeaderboardPage(supabase, id, 0, TOP_N - 1),
          currentUserId ? fetchUserEntry(supabase, id, currentUserId) : null,
        ]);
        patch(id, {
          rows,
          userEntry,
          hasMore: rows.length === TOP_N,
          loaded: true,
          loading: false,
        });
      } catch {
        patch(id, { loaded: true, loading: false, failed: true });
      }
    },
    [supabase, currentUserId, patch]
  );

  const loadMore = useCallback(
    async (id: LeaderboardTab) => {
      const current = tabs[id];
      if (current.loading || !current.hasMore) return;
      patch(id, { loading: true });
      const from = current.rows.length;
      const to = from + PAGE_SIZE - 1;
      try {
        const more = await fetchLeaderboardPage(supabase, id, from, to);
        patch(id, {
          rows: [...current.rows, ...more],
          hasMore: more.length === PAGE_SIZE,
          loading: false,
        });
      } catch {
        patch(id, { loading: false });
      }
    },
    [supabase, tabs, patch]
  );

  const selectTab = useCallback(
    (id: LeaderboardTab) => {
      setTab(id);
      if (!tabs[id].loaded && !tabs[id].loading) void loadTab(id);
    },
    [tabs, loadTab]
  );

  const state = tabs[tab];
  const userVisible =
    currentUserId !== null &&
    state.rows.some((r) => r.user_id === currentUserId);
  const showPinned =
    currentUserId !== null && state.userEntry !== null && !userVisible;

  return (
    <div>
      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1">
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTab(t.id)}
              aria-pressed={active}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-neon-cyan/15 text-neon-cyan glow-cyan"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Body */}
      {state.failed ? (
        <EmptyState
          title="Leaderboard isn’t available yet"
          body="The leaderboard views haven’t been created. Run the latest migration, then refresh."
        />
      ) : !state.loaded && state.loading ? (
        <p className="py-16 text-center text-muted">Loading…</p>
      ) : state.rows.length === 0 ? (
        <EmptyState
          title="No scores yet"
          body="Be the first to climb the board."
          cta
        />
      ) : (
        <>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-muted">
                <th className="w-16 py-2 pl-3 font-medium">Rank</th>
                <th className="py-2 font-medium">Player</th>
                <th className="py-2 pr-3 text-right font-medium">Score</th>
              </tr>
            </thead>
            <tbody>
              {state.rows.map((row) => (
                <Row
                  key={row.user_id}
                  row={row}
                  isCurrent={row.user_id === currentUserId}
                />
              ))}
            </tbody>
          </table>

          {state.hasMore && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => void loadMore(tab)}
                disabled={state.loading}
                className="rounded-full border border-white/15 px-6 py-2 text-sm text-muted transition-colors hover:border-neon-cyan/60 hover:text-neon-cyan disabled:opacity-50"
              >
                {state.loading ? "Loading…" : "Load more"}
              </button>
            </div>
          )}

          {/* Pinned "you" row when the current user is outside the loaded list */}
          {showPinned && state.userEntry && (
            <div className="mt-6 border-t border-white/10 pt-4">
              <div className="flex items-center gap-4 rounded-lg border border-neon-cyan/40 bg-neon-cyan/5 px-3 py-2.5">
                <span className="w-12 font-mono text-neon-cyan">
                  #{state.userEntry.rank}
                </span>
                <span className="flex-1 font-medium text-neon-cyan glow-cyan">
                  You
                </span>
                <span className="pr-1 font-mono font-semibold">
                  {formatScore(state.userEntry.score)}
                </span>
              </div>
            </div>
          )}

          {/* Logged-in, no score yet */}
          {currentUserId !== null &&
            state.userEntry === null &&
            !state.loading && (
              <p className="mt-6 border-t border-white/10 pt-4 text-center text-sm text-muted">
                You haven’t set a score on this board yet.{" "}
                <Link href="/play" className="text-neon-cyan hover:underline">
                  Play a game →
                </Link>
              </p>
            )}
        </>
      )}
    </div>
  );
}

function Row({
  row,
  isCurrent,
}: {
  row: LeaderboardRow;
  isCurrent: boolean;
}) {
  const top3 = row.rank <= 3;
  return (
    <tr
      className={`border-b border-white/5 ${
        isCurrent ? "bg-neon-cyan/10" : "hover:bg-white/[0.03]"
      }`}
    >
      <td className="py-2.5 pl-3">
        <span
          className={`font-mono ${
            top3 ? "text-neon-magenta glow-magenta" : "text-muted"
          }`}
        >
          #{row.rank}
        </span>
      </td>
      <td className="py-2.5">
        <span className={isCurrent ? "font-semibold text-neon-cyan" : ""}>
          {row.username ?? "anonymous"}
        </span>
        {isCurrent && <span className="ml-2 text-xs text-neon-cyan">(you)</span>}
        {row.is_pro && <ProBadge />}
      </td>
      <td className="py-2.5 pr-3 text-right font-mono font-semibold">
        {formatScore(row.score)}
      </td>
    </tr>
  );
}

function EmptyState({
  title,
  body,
  cta,
}: {
  title: string;
  body: string;
  cta?: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] py-20 text-center">
      <p className="text-lg font-semibold text-foreground">{title}</p>
      <p className="mt-2 max-w-xs text-sm text-muted">{body}</p>
      {cta && (
        <Link
          href="/play"
          className="mt-6 rounded-full border border-neon-cyan/60 px-6 py-2.5 text-sm font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10"
        >
          Play now
        </Link>
      )}
    </div>
  );
}

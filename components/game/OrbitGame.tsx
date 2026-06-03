"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GameEngine } from "@/lib/game/engine";
import { AudioEngine } from "@/lib/game/audio";
import type { GamePhase, Skin } from "@/lib/game/types";

const MUTE_STORAGE_KEY = "orbit:muted";

/** Score-submission UI state for the game-over overlay. */
type Submission =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved"; best: number; isBest: boolean }
  | { status: "login" }
  | { status: "error"; message: string };

export interface OrbitGameProps {
  /** Cosmetic skin to render the player dot + trail. Defaults to the neon skin. */
  skin?: Skin;
  /**
   * Whether the viewer is signed in. Passed from the server page. Playing never
   * requires auth — this only decides whether the final score is submitted.
   */
  isAuthenticated?: boolean;
  /**
   * HOOK: fires once per run with the final score, in addition to the built-in
   * submission. Optional external observer.
   */
  onGameOver?: (score: number) => void;
  className?: string;
}

export default function OrbitGame({
  skin,
  isAuthenticated = false,
  onGameOver,
  className,
}: OrbitGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);

  // Keep the latest onGameOver without re-creating the engine.
  const onGameOverRef = useRef(onGameOver);
  useEffect(() => {
    onGameOverRef.current = onGameOver;
  });

  // Wall-clock start of the current run, for the duration plausibility hint.
  const runStartRef = useRef<number>(0);

  const [phase, setPhase] = useState<GamePhase>("idle");
  const [score, setScore] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [submission, setSubmission] = useState<Submission>({ status: "idle" });
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === "1";
  });

  // Submit handler kept in a ref so the once-created engine always calls the
  // latest version (which closes over the current isAuthenticated value).
  const submitRef = useRef<(finalScore: number) => void>(() => {});
  useEffect(() => {
    submitRef.current = (s: number) => {
      if (!isAuthenticated) {
        setSubmission({ status: "login" });
        return;
      }
      setSubmission({ status: "saving" });

      const durationSeconds = runStartRef.current
        ? (Date.now() - runStartRef.current) / 1000
        : null;

      fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score: s, durationSeconds }),
      })
        .then(async (res) => {
          if (res.status === 401) {
            // Session expired since page load — invite re-login.
            setSubmission({ status: "login" });
            return;
          }
          if (!res.ok) {
            const data = await res.json().catch(() => null);
            setSubmission({
              status: "error",
              message: data?.error ?? "Could not save score.",
            });
            return;
          }
          const data = await res.json();
          setSubmission({
            status: "saved",
            best: data.best ?? s,
            isBest: Boolean(data.isBest),
          });
        })
        .catch(() => {
          setSubmission({
            status: "error",
            message: "Network error — score not saved.",
          });
        });
    };
  }, [isAuthenticated]);

  // Create the engine once on mount.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const audio = new AudioEngine();
    audioRef.current = audio;
    // Apply the restored mute preference (read in the state initializer).
    audio.setMuted(muted);

    const engine = new GameEngine(canvas, {
      skin,
      audio,
      callbacks: {
        onScoreChange: setScore,
        onPhaseChange: setPhase,
        onGameOver: (s) => {
          setFinalScore(s);
          console.log("[Orbit] game over, score =", s);
          onGameOverRef.current?.(s);
          // Submit when signed in; otherwise prompt to log in (never gates play).
          submitRef.current(s);
        },
      },
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
    // Engine is intentionally created once; skin updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply skin changes without rebuilding the engine.
  useEffect(() => {
    if (skin) engineRef.current?.setSkin(skin);
  }, [skin]);

  const handleStart = useCallback(() => {
    setScore(0);
    setSubmission({ status: "idle" });
    runStartRef.current = Date.now();
    engineRef.current?.start();
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(MUTE_STORAGE_KEY, next ? "1" : "0");
      }
      return next;
    });
  }, []);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-background select-none ${
        className ?? "h-full w-full"
      }`}
      onPointerDown={phase === "idle" ? handleStart : undefined}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none"
        aria-label="Orbit game canvas"
      />

      {/* Live score */}
      {phase === "playing" && (
        <div className="pointer-events-none absolute left-4 top-4 font-mono text-2xl font-bold text-neon-cyan glow-cyan">
          {score}
        </div>
      )}

      {/* Mute toggle (always available) */}
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={toggleMute}
        aria-label={muted ? "Unmute" : "Mute"}
        suppressHydrationWarning
        className="absolute right-4 top-4 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-muted transition-colors hover:text-neon-cyan"
      >
        {muted ? "🔇 Muted" : "🔊 Sound"}
      </button>

      {/* Start screen */}
      {phase === "idle" && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-2xl font-bold text-neon-cyan glow-cyan sm:text-3xl">
            Click / tap to play
          </p>
          <p className="mt-3 max-w-xs text-sm text-muted">
            Move to steer your dot. Grab the magenta orbs, dodge the shapes.
          </p>
        </div>
      )}

      {/* Game over screen */}
      {phase === "gameover" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-center backdrop-blur-sm">
          <p className="text-sm uppercase tracking-[0.3em] text-neon-magenta glow-magenta">
            Game Over
          </p>
          <p className="mt-3 font-mono text-6xl font-extrabold text-foreground">
            {finalScore}
          </p>

          {/* Submission status / login prompt */}
          <div className="mt-4 flex min-h-[2.5rem] items-center justify-center px-6 text-sm">
            {submission.status === "saving" && (
              <span className="text-muted">Saving score…</span>
            )}
            {submission.status === "saved" && (
              <span className="text-neon-cyan glow-cyan">
                {submission.isBest
                  ? "Score saved! New best! 🎉"
                  : `Score saved! Your best: ${submission.best}`}
              </span>
            )}
            {submission.status === "login" && (
              <Link
                href="/login"
                onPointerDown={(e) => e.stopPropagation()}
                className="text-neon-magenta underline-offset-4 hover:underline glow-magenta"
              >
                Log in to save your score &amp; hit the leaderboard →
              </Link>
            )}
            {submission.status === "error" && (
              <span className="text-neon-magenta">{submission.message}</span>
            )}
          </div>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleStart}
            className="mt-6 rounded-full border border-neon-cyan/60 px-8 py-3 text-sm font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10 hover:shadow-[0_0_24px_rgba(0,240,255,0.4)]"
          >
            Play again
          </button>
        </div>
      )}
    </div>
  );
}

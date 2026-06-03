import Link from "next/link";

export const metadata = { title: "Lost in orbit · 404" };

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-mono text-7xl font-extrabold sm:text-8xl">
        <span className="text-neon-cyan glow-cyan">4</span>
        <span className="text-neon-magenta glow-magenta">0</span>
        <span className="text-neon-cyan glow-cyan">4</span>
      </p>
      <h1 className="mt-6 text-2xl font-bold">Lost in orbit</h1>
      <p className="mt-2 max-w-xs text-sm text-muted">
        This page drifted off the map. Let&apos;s get you back on track.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full border border-neon-cyan/60 px-6 py-2.5 text-sm font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10"
        >
          Back home
        </Link>
        <Link
          href="/play"
          className="rounded-full border border-white/15 px-6 py-2.5 text-sm font-semibold text-muted transition-colors hover:border-neon-magenta/60 hover:text-neon-magenta"
        >
          Play a game
        </Link>
      </div>
    </main>
  );
}

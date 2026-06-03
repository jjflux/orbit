import Link from "next/link";
import Nav from "@/components/Nav";
import { site } from "@/lib/site";

export const metadata = {
  title: "About · Orbit",
  description: "Why I built Orbit — the game is the hook; the engineering underneath is the real deliverable.",
};

// Exact copy — do not edit wording.
const PARAGRAPHS = [
  "Most of my portfolio is visual, generative work — fun to look at, but light on backend. I built Orbit as a deliberate forcing function: a small, genuinely fun product that can't exist without the full production stack.",
  "Real user accounts, a Postgres database with row-level security, a global leaderboard, and server-side score validation to stop cheaters — the same foundation the client software I build runs on.",
  "The game is the hook; the engineering underneath is the real deliverable.",
];

export default function AboutPage() {
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neon-magenta glow-magenta">
          About
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Why I built{" "}
          <span className="text-neon-cyan glow-cyan">this</span>
        </h1>

        <div className="mt-8 space-y-6 text-lg leading-relaxed text-foreground/90">
          {PARAGRAPHS.map((p, i) => (
            <p key={i} className={i === PARAGRAPHS.length - 1 ? "text-neon-cyan glow-cyan" : undefined}>
              {p}
            </p>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-4">
          <Link
            href="/play"
            className="rounded-full border border-neon-cyan/60 px-6 py-2.5 text-sm font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10 hover:shadow-[0_0_24px_rgba(0,240,255,0.4)]"
          >
            Play Orbit
          </Link>
          <Link
            href="/leaderboard"
            className="rounded-full border border-white/15 px-6 py-2.5 text-sm font-semibold text-muted transition-colors hover:border-neon-magenta/60 hover:text-neon-magenta"
          >
            View leaderboard
          </Link>
        </div>
      </main>

      <footer className="px-6 py-8 text-center text-xs text-muted">
        © {site.name}. A neon arcade experiment.
      </footer>
    </>
  );
}

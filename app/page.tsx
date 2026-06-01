import Link from "next/link";
import Nav from "@/components/Nav";
import { site } from "@/lib/site";

export default function Home() {
  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="text-6xl font-extrabold tracking-tight sm:text-8xl">
          <span className="text-neon-cyan glow-cyan">Or</span>
          <span className="text-neon-magenta glow-magenta">bit</span>
        </h1>

        <p className="mt-6 text-lg text-muted sm:text-xl">{site.tagline}</p>

        <Link
          href="/login"
          className="mt-10 rounded-full border border-neon-cyan/60 px-8 py-3 text-sm font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10 hover:shadow-[0_0_24px_rgba(0,240,255,0.4)]"
        >
          Play now
        </Link>
      </main>

      <footer className="px-6 py-8 text-center text-xs text-muted">
        © {site.name}. A neon arcade experiment.
      </footer>
    </>
  );
}

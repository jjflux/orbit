import Link from "next/link";
import Nav from "@/components/Nav";
import OrbitGame from "@/components/game/OrbitGame";
import { site } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { getSelectedSkinId } from "@/lib/supabase/profile";
import { getSkin } from "@/lib/game/skins";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Logged-in players get their saved skin; logged-out players get Default.
  const skin = getSkin(user ? await getSelectedSkinId() : null);

  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <div className="text-center">
          <h1 className="text-5xl font-extrabold tracking-tight sm:text-7xl">
            <span className="text-neon-cyan glow-cyan">Or</span>
            <span className="text-neon-magenta glow-magenta">bit</span>
          </h1>
          <p className="mt-4 text-lg text-muted">{site.tagline}</p>
        </div>

        <div className="mt-8">
          {/* Playable by everyone — no login required. */}
          <OrbitGame
            skin={skin}
            isAuthenticated={!!user}
            className="h-[60vh] min-h-[440px] w-full"
          />
        </div>

        <div className="mt-4 text-center text-sm">
          <Link
            href="/play"
            className="text-muted transition-colors hover:text-neon-cyan"
          >
            Open full-screen ↗
          </Link>
        </div>
      </main>

      <footer className="px-6 py-8 text-center text-xs text-muted">
        © {site.name}. A neon arcade experiment.
      </footer>
    </>
  );
}

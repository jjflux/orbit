import Nav from "@/components/Nav";
import OrbitGame from "@/components/game/OrbitGame";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Play · Orbit" };

/**
 * Public play route — NOT gated behind auth. Anyone can play; submitting a
 * score requires login, but playing never does.
 */
export default async function PlayPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col p-4">
        <OrbitGame
          isAuthenticated={!!user}
          className="h-full min-h-[480px] w-full flex-1"
        />
      </main>
    </>
  );
}

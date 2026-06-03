import Nav from "@/components/Nav";
import OrbitGame from "@/components/game/OrbitGame";
import { createClient } from "@/lib/supabase/server";
import { getSelectedSkinId } from "@/lib/supabase/profile";
import { getSkin } from "@/lib/game/skins";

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

  // Logged-in players get their saved skin; logged-out players get Default.
  const skin = getSkin(user ? await getSelectedSkinId() : null);

  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col p-4">
        <OrbitGame
          skin={skin}
          isAuthenticated={!!user}
          className="h-full min-h-[480px] w-full flex-1"
        />
      </main>
    </>
  );
}

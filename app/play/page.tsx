import Nav from "@/components/Nav";
import OrbitGame from "@/components/game/OrbitGame";

export const metadata = { title: "Play · Orbit" };

/**
 * Public play route — NOT gated behind auth. Anyone can play; saving scores
 * will require login later, but playing never does.
 */
export default function PlayPage() {
  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col p-4">
        <OrbitGame className="h-full min-h-[480px] w-full flex-1" />
      </main>
    </>
  );
}

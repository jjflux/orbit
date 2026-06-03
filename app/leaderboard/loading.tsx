import Spinner from "@/components/ui/Spinner";

export default function Loading() {
  return (
    <main className="flex flex-1 flex-col">
      <Spinner label="Loading leaderboard…" />
    </main>
  );
}

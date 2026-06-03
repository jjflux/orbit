"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface for debugging; replace with real error reporting if desired.
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-neon-magenta glow-magenta">
        Something glitched
      </p>
      <h1 className="mt-4 text-2xl font-bold">An unexpected error occurred</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Sorry about that — it&apos;s not you. Try again, or head back home.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full border border-neon-cyan/60 px-6 py-2.5 text-sm font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-white/15 px-6 py-2.5 text-sm font-semibold text-muted transition-colors hover:border-neon-magenta/60 hover:text-neon-magenta"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}

/** Small neon loading spinner. */
export default function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center"
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-neon-cyan" />
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}

/** Small neon "Pro" badge shown next to players with is_pro = true. */
export default function ProBadge() {
  return (
    <span
      title="Pro player"
      aria-label="Pro"
      className="ml-2 inline-flex items-center gap-0.5 rounded-full border border-neon-magenta/50 bg-neon-magenta/10 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase leading-none tracking-wide text-neon-magenta glow-magenta"
    >
      <span aria-hidden>✦</span>
      Pro
    </span>
  );
}

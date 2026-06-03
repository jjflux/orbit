"use client";

import { useActionState, useState } from "react";
import {
  updateSkin,
  type SettingsState,
} from "@/app/dashboard/settings/actions";
import { SKIN_LIST } from "@/lib/game/skins";
import type { Skin } from "@/lib/game/types";

/** CSS preview of a skin's trail (gradient or fading solid color). */
function trailCss(skin: Skin): string {
  const stops = skin.trail.colors ?? ["transparent", skin.trail.color];
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

function Swatch({ skin }: { skin: Skin }) {
  return (
    <div
      className="relative h-10 w-full overflow-hidden rounded-md"
      style={{ background: trailCss(skin) }}
      aria-hidden
    >
      <span
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full"
        style={{
          width: 14,
          height: 14,
          background: skin.player.color,
          boxShadow: `0 0 12px 2px ${skin.player.glow}`,
        }}
      />
    </div>
  );
}

export default function SkinPicker({
  currentSkinId,
}: {
  currentSkinId: string;
}) {
  const [selected, setSelected] = useState(currentSkinId);
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    updateSkin,
    undefined
  );

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="skin" value={selected} />

      <div
        role="radiogroup"
        aria-label="Player skin"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {SKIN_LIST.map((skin) => {
          const active = skin.id === selected;
          return (
            <button
              key={skin.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSelected(skin.id)}
              className={`rounded-xl border p-3 text-left transition-all ${
                active
                  ? "border-neon-cyan/70 bg-neon-cyan/5 shadow-[0_0_18px_rgba(0,240,255,0.25)]"
                  : "border-white/10 bg-white/[0.02] hover:border-white/25"
              }`}
            >
              <Swatch skin={skin} />
              <span className="mt-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">
                  {skin.name}
                </span>
                {active && (
                  <span className="text-xs text-neon-cyan glow-cyan">●</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {state?.error && (
        <p
          role="alert"
          className="rounded-lg border border-neon-magenta/40 bg-neon-magenta/10 px-3 py-2 text-sm text-neon-magenta"
        >
          {state.error}
        </p>
      )}
      {state?.message && (
        <p
          role="status"
          className="rounded-lg border border-neon-cyan/40 bg-neon-cyan/10 px-3 py-2 text-sm text-neon-cyan"
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-neon-cyan px-5 py-2.5 text-sm font-semibold text-black transition-all hover:shadow-[0_0_24px_rgba(0,240,255,0.5)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save skin"}
      </button>
    </form>
  );
}

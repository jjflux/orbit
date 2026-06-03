"use client";

import { useActionState } from "react";
import {
  updateUsername,
  type SettingsState,
} from "@/app/dashboard/settings/actions";

export default function UsernameForm({
  currentUsername,
}: {
  currentUsername: string;
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    updateUsername,
    undefined
  );

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="username"
          className="block text-xs font-medium text-muted"
        >
          Display name
        </label>
        <input
          id="username"
          name="username"
          type="text"
          required
          minLength={3}
          maxLength={20}
          pattern="[a-zA-Z0-9_]+"
          autoComplete="username"
          defaultValue={currentUsername}
          className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-neon-cyan/70 focus:shadow-[0_0_16px_rgba(0,240,255,0.25)]"
        />
        <p className="text-[11px] text-muted/70">
          3–20 characters · letters, numbers, underscores · must be unique. This
          is the name shown on the leaderboard.
        </p>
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
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { signup, type AuthState } from "@/app/auth/actions";
import { FormMessage } from "./AuthShell";
import { inputClass, labelClass, primaryBtnClass } from "./ui";

export default function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    signup,
    undefined
  );

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="username" className={labelClass}>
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
          placeholder="neon_pilot"
          className={inputClass}
        />
        <p className="text-[11px] text-muted/70">
          3–20 characters · letters, numbers, underscores · must be unique
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className={inputClass}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
          className={inputClass}
        />
      </div>

      <FormMessage error={state?.error} message={state?.message} />

      <button type="submit" disabled={pending} className={primaryBtnClass}>
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}

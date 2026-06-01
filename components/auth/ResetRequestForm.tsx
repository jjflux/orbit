"use client";

import { useActionState } from "react";
import { requestPasswordReset, type AuthState } from "@/app/auth/actions";
import { FormMessage } from "./AuthShell";
import { inputClass, labelClass, primaryBtnClass } from "./ui";

export default function ResetRequestForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    requestPasswordReset,
    undefined
  );

  return (
    <form action={action} className="space-y-4">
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

      <FormMessage error={state?.error} message={state?.message} />

      <button type="submit" disabled={pending} className={primaryBtnClass}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { updatePassword, type AuthState } from "@/app/auth/actions";
import { FormMessage } from "./AuthShell";
import { inputClass, labelClass, primaryBtnClass } from "./ui";

export default function UpdatePasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    updatePassword,
    undefined
  );

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="password" className={labelClass}>
          New password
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
        {pending ? "Saving…" : "Set new password"}
      </button>
    </form>
  );
}

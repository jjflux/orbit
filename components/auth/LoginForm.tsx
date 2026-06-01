"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, loginWithMagicLink, type AuthState } from "@/app/auth/actions";
import { FormMessage } from "./AuthShell";
import {
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "./ui";

export default function LoginForm() {
  const [pwState, pwAction, pwPending] = useActionState<AuthState, FormData>(
    login,
    undefined
  );
  const [linkState, linkAction, linkPending] = useActionState<
    AuthState,
    FormData
  >(loginWithMagicLink, undefined);

  return (
    <div className="space-y-5">
      <form action={pwAction} className="space-y-4">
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
          <div className="flex items-center justify-between">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <Link
              href="/reset"
              className="text-xs text-muted hover:text-neon-cyan"
            >
              Forgot?
            </Link>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className={inputClass}
          />
        </div>

        <FormMessage error={pwState?.error} />

        <button type="submit" disabled={pwPending} className={primaryBtnClass}>
          {pwPending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-white/10" />
        or
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <form action={linkAction} className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="magic-email" className={labelClass}>
            Email me a magic link
          </label>
          <input
            id="magic-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        <FormMessage error={linkState?.error} message={linkState?.message} />

        <button
          type="submit"
          disabled={linkPending}
          className={secondaryBtnClass}
        >
          {linkPending ? "Sending…" : "Send magic link"}
        </button>
      </form>
    </div>
  );
}

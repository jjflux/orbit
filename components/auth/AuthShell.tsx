import Link from "next/link";

/** Centered neon card wrapper shared by all auth pages. */
export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-8 block text-center font-mono text-2xl font-bold tracking-tight"
        >
          <span className="text-neon-cyan glow-cyan">Or</span>
          <span className="text-neon-magenta glow-magenta">bit</span>
        </Link>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-7 shadow-[0_0_40px_rgba(0,0,0,0.5)]">
          <h1 className="text-xl font-semibold text-foreground">{title}</h1>
          {subtitle ? (
            <p className="mt-1 text-sm text-muted">{subtitle}</p>
          ) : null}
          <div className="mt-6">{children}</div>
        </div>

        {footer ? (
          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        ) : null}
      </div>
    </main>
  );
}

/** Inline feedback row (error in magenta, success in cyan). */
export function FormMessage({
  error,
  message,
}: {
  error?: string;
  message?: string;
}) {
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-lg border border-neon-magenta/40 bg-neon-magenta/10 px-3 py-2 text-sm text-neon-magenta"
      >
        {error}
      </p>
    );
  }
  if (message) {
    return (
      <p
        role="status"
        className="rounded-lg border border-neon-cyan/40 bg-neon-cyan/10 px-3 py-2 text-sm text-neon-cyan"
      >
        {message}
      </p>
    );
  }
  return null;
}

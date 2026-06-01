import Link from "next/link";
import { navLinks, site } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/auth/actions";

/**
 * Auth-aware top navigation. Reads the session on the server and shows either
 * Login/Sign up (logged out) or the display name + Logout (logged in).
 */
export default async function Nav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const displayName = user
    ? ((user.user_metadata?.username as string | undefined) ?? user.email)
    : null;

  return (
    <header className="w-full border-b border-white/5">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="font-mono text-xl font-bold tracking-tight text-neon-cyan glow-cyan"
        >
          {site.name}
        </Link>

        <ul className="flex items-center gap-6 text-sm">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="text-muted transition-colors hover:text-neon-magenta hover:glow-magenta"
              >
                {link.label}
              </Link>
            </li>
          ))}

          {user ? (
            <>
              <li>
                <Link
                  href="/dashboard"
                  className="text-foreground transition-colors hover:text-neon-cyan"
                >
                  {displayName}
                </Link>
              </li>
              <li>
                <form action={logout}>
                  <button
                    type="submit"
                    className="text-muted transition-colors hover:text-neon-magenta"
                  >
                    Logout
                  </button>
                </form>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link
                  href="/login"
                  className="text-muted transition-colors hover:text-neon-cyan"
                >
                  Login
                </Link>
              </li>
              <li>
                <Link
                  href="/signup"
                  className="rounded-full border border-neon-cyan/60 px-4 py-1.5 font-semibold text-neon-cyan transition-all hover:bg-neon-cyan/10"
                >
                  Sign up
                </Link>
              </li>
            </>
          )}
        </ul>
      </nav>
    </header>
  );
}

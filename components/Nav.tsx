import Link from "next/link";
import { navLinks, site } from "@/lib/site";

/**
 * Top navigation bar with the Orbit wordmark and placeholder section links.
 * The links are intentionally dead for now (no routes exist yet).
 */
export default function Nav() {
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
        </ul>
      </nav>
    </header>
  );
}

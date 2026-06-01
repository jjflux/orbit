/**
 * Central site configuration. Keeping these in one place avoids hard-coding
 * the wordmark, tagline, and nav links across components.
 */

export const site = {
  name: "Orbit",
  tagline: "Dodge. Collect. Climb the leaderboard.",
} as const;

export type NavLink = {
  href: string;
  label: string;
};

// Always-visible section links. Auth links (Login/Sign up vs. Logout) are
// rendered separately by the nav based on session state.
export const navLinks: NavLink[] = [
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/about", label: "About" },
];

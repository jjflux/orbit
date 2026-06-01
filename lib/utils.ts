/**
 * Small class-name joiner. Filters out falsy values so conditional classes
 * stay readable at the call site (e.g. cn("base", active && "active")).
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Server-side Supabase client bound to the request's cookie jar. Use this in
 * server components, server actions, and route handlers. Uses only the public
 * anon key — auth is scoped to the signed-in user via cookies.
 *
 * `cookies()` is async in Next 15+, so this helper is async too.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // `setAll` can be called from a server component, where setting
            // cookies is not allowed. The middleware refreshes the session, so
            // this is safe to ignore.
          }
        },
      },
    }
  );
}

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase auth session on every matched navigation and writes
 * any rotated auth cookies back onto the response. Without this, server
 * components would eventually read a stale/expired token.
 *
 * IMPORTANT (per @supabase/ssr guidance): do not run logic between creating the
 * client and calling getUser(), and always return the `supabaseResponse` object
 * as-is so the refreshed cookies survive.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh the session. Do not remove or add code between here and the return.
  await supabase.auth.getUser();

  return supabaseResponse;
}

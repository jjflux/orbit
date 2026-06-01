import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Privileged Supabase client using the SERVICE ROLE key. This bypasses Row
 * Level Security, so it must NEVER reach the browser.
 *
 * The `server-only` import above causes a build-time error if this module is
 * ever imported into a client component, which is our hard guarantee that the
 * service-role key cannot leak to the client bundle.
 *
 * Use sparingly — only in trusted server code (API routes / webhooks) that
 * legitimately needs to act outside a single user's RLS scope.
 */
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }

  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

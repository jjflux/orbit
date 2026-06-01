import { redirect } from "next/navigation";
import Nav from "@/components/Nav";
import { createClient } from "@/lib/supabase/server";
import { getOrCreateProfile } from "@/lib/supabase/profile";

export const metadata = { title: "Dashboard · Orbit" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protected route: bounce anonymous visitors to sign in.
  if (!user) redirect("/login");

  // Safety net: ensure a profile exists (no-ops gracefully until the table
  // is created in the next phase).
  const { profile } = await getOrCreateProfile();
  const displayName =
    profile?.username ??
    (user.user_metadata?.username as string | undefined) ??
    user.email;

  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
        <h1 className="text-3xl font-bold">
          Welcome,{" "}
          <span className="text-neon-cyan glow-cyan">{displayName}</span>
        </h1>
        <p className="mt-3 text-muted">
          You&apos;re signed in. This protected dashboard confirms session
          handling works end to end.
        </p>

        <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.02] p-5 text-sm text-muted">
          <p>
            <span className="text-foreground">Email:</span> {user.email}
          </p>
          <p className="mt-1">
            <span className="text-foreground">Pro:</span>{" "}
            {profile?.is_pro ? "Yes" : "No"}
          </p>
        </div>
      </main>
    </>
  );
}

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/supabase/profile";
import UsernameForm from "@/components/dashboard/UsernameForm";

export const metadata = { title: "Settings · Orbit" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await getProfile();
  const currentUsername =
    profile?.username ??
    (user.user_metadata?.username as string | undefined) ??
    "";

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
        <h2 className="text-sm font-semibold text-foreground">Display name</h2>
        <p className="mt-1 mb-5 text-xs text-muted">
          Signed in as <span className="text-foreground">{user.email}</span>
        </p>
        <UsernameForm currentUsername={currentUsername} />
      </section>
    </div>
  );
}

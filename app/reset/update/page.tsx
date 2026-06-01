import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import UpdatePasswordForm from "@/components/auth/UpdatePasswordForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Set new password · Orbit" };

/**
 * Landing page for the password-reset link. The /auth/callback handler has
 * already exchanged the recovery code for a session before redirecting here, so
 * the user is authenticated and can set a new password. If they arrived without
 * a valid session (expired/used link), point them back to request a new one.
 */
export default async function UpdatePasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <AuthShell
        title="Link expired"
        subtitle="This reset link is invalid or has already been used."
        footer={
          <Link href="/reset" className="text-neon-cyan hover:underline">
            Request a new link
          </Link>
        }
      >
        <p className="text-sm text-muted">
          Password reset links can only be used once and expire after a short
          time. Request a fresh one to continue.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password you haven't used before."
    >
      <UpdatePasswordForm />
    </AuthShell>
  );
}

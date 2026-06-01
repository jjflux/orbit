import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import ResetRequestForm from "@/components/auth/ResetRequestForm";

export const metadata = { title: "Reset password · Orbit" };

export default function ResetPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="We'll email you a link to set a new one."
      footer={
        <Link href="/login" className="text-neon-cyan hover:underline">
          Back to sign in
        </Link>
      }
    >
      <ResetRequestForm />
    </AuthShell>
  );
}

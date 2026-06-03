import { redirect } from "next/navigation";
import Nav from "@/components/Nav";
import DashboardTabs from "@/components/dashboard/DashboardTabs";
import { createClient } from "@/lib/supabase/server";

/**
 * Auth gate for the entire account area. Every /dashboard* route is gated here:
 * unauthenticated visitors are redirected to /login.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
        <div className="mb-8">
          <DashboardTabs />
        </div>
        {children}
      </main>
    </>
  );
}

import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth-session";
import AppSidebar from "./AppSidebar";

/**
 * Protected workspace area. One server-side guard for /dashboard,
 * /assistant, and /knowledge (previously only /dashboard redirected;
 * the other pages rendered empty when logged out).
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      <AppSidebar />
      <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col px-4 py-6 sm:py-10 lg:px-8">
        {children}
      </div>
    </div>
  );
}

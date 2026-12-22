"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { Sidebar } from "./sidebar";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const showShell = !!pathname && pathname !== "/" && !pathname.startsWith("/auth");

  async function handleLogout() {
    try {
      await signOut();
    } finally {
      router.push("/auth/login");
      router.refresh();
    }
  }

  if (!showShell) return <>{children}</>;

  const sidebarUser = {
    full_name:
      profile?.full_name ??
      (user?.user_metadata?.full_name as string | undefined) ??
      null,
    email: user?.email ?? null,
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        user={sidebarUser}
        onLogout={handleLogout}
        className="sticky top-0 hidden h-screen w-[15vw] min-w-[220px] max-w-[300px] border-r border-border lg:flex"
      />

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-[80%] max-w-xs border-r border-border lg:hidden ${
          mobileOpen ? "block" : "hidden"
        }`}
      >
        <Sidebar
          user={sidebarUser}
          onLogout={handleLogout}
          onClose={() => setMobileOpen(false)}
          className="h-screen w-full"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/dashboard" className="text-base font-bold tracking-tight">
            FinTrack
          </Link>
        </div>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
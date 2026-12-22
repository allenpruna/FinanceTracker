"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  BarChart3,
  Settings,
  LogOut,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarUser {
  full_name?: string | null;
  email?: string | null;
}

interface SidebarProps {
  user: SidebarUser | null;
  onLogout: () => void;
  onClose?: () => void;
  className?: string;
}

const primaryItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, soon: false },
  { name: "Wallet", href: "/wallet", icon: Wallet, soon: true },
  { name: "Transactions", href: "/transactions", icon: ArrowLeftRight, soon: false },
  { name: "Analytics", href: "/analytics", icon: BarChart3, soon: true },
];

export function Sidebar({ user, onLogout, onClose, className }: SidebarProps) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/transactions")
      return pathname === "/transactions" || pathname.startsWith("/transactions/");
    if (href === "/settings") return pathname === "/settings";
    return false;
  }

  return (
    <aside className={cn("flex flex-col bg-card border-r border-border", className)}>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
        <Link href="/dashboard" className="text-lg font-bold tracking-tight">
          FinTrack
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main navigation">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          if (item.soon) {
            return (
              <div
                key={item.name}
                title="Coming soon"
                className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-5 w-5" />
                  {item.name}
                </span>
                <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Soon
                </span>
              </div>
            );
          }
          const active = isActive(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "text-primary-foreground")} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        {user && (
          <div className="mb-3 flex items-center gap-3 px-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
              {(user.full_name?.charAt(0) || user.email?.charAt(0) || "U").toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.full_name || "User"}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
        )}
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            isActive("/settings")
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          )}
        >
          <Settings className="h-5 w-5" />
          Settings
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
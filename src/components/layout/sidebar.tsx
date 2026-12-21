"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Wallet,
  PiggyBank,
  Settings,
  BarChart3,
  CreditCard,
  RefreshCw,
  Plus,
  LogOut,
  Menu,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Transactions", href: "/transactions", icon: Wallet },
  { name: "Budgets", href: "/budgets", icon: PiggyBank },
  { name: "Savings Goals", href: "/savings", icon: PiggyBank },
  { name: "Accounts", href: "/accounts", icon: CreditCard },
  { name: "Recurring", href: "/recurring", icon: RefreshCw },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user: { full_name: string | null; email: string | null };
}

export function Sidebar({ isOpen, onClose, user }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-input transition-transform duration-300 transform",
        isOpen ? "translate-x-0" : "-translate-x-full",
        "lg:relative lg:translate-x-0 lg:static"
      )}
    >
      <div className="flex h-full flex-col">
        <div className="h-16 border-b border-input flex items-center justify-between px-6">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="font-bold text-lg tracking-tighter">FinTrack</span>
          </Link>
          <button
            onClick={onClose}
            className="lg:hidden p-1 text-muted-foreground hover:bg-accent rounded-md"
            aria-label="Close sidebar"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <Icon className={cn("h-5 w-5", isActive ? "text-primary-foreground" : "")} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-input">
          <div className="flex items-center gap-3 px-3 py-2 mb-4">
            <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
              {user.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {user.full_name || "User"}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {user.email || ""}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              // sign out handled by parent
            }}
            className="w-full"
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </Button>
        </div>
      </div>
    </aside>
  );
}

export interface SidebarTriggerProps {}
export function SidebarTrigger() {
  return (
    <button className="lg:hidden p-2 text-muted-foreground hover:bg-accent rounded-md">
      <Menu className="h-4 w-4" />
    </button>
  );
}

export default Sidebar;

"use client";

import { AuthProvider } from "@/contexts/auth-context";
import { DashboardShell } from "./dashboard-shell";

interface LayoutProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: LayoutProps) {
  return <DashboardShell>{children}</DashboardShell>;
}

export function ClientWrapper({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}
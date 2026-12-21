"use client";

import * as React from "react";
import { AuthProvider } from "@/contexts/auth-context";

interface LayoutProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: LayoutProps) {
  return <div className="min-h-screen bg-background">{children}</div>;
}

export function ClientWrapper({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}

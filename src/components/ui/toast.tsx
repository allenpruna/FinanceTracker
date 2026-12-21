"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ToastProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function Toast({ title, description, action }: ToastProps) {
  return (
    <div className="w-full max-w-sm border border-input bg-background text-foreground shadow-lg rounded-lg p-4">
      <div className="flex gap-3">
        <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground text-sm font-medium">
          !
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold">{title}</h3>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
    </div>
  );
}

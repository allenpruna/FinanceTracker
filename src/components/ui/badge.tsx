"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "income" | "expense" | "savings";
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", ...props }, ref) => {
    const variants = {
      default: "bg-secondary text-secondary-foreground",
      secondary: "bg-secondary text-secondary-foreground",
      destructive: "bg-destructive text-destructive-foreground",
      outline: "border border-input",
      income: "bg-finance-income/10 text-finance-income border border-finance-income/20",
      expense: "bg-finance-expense/10 text-finance-expense border border-finance-expense/20",
      savings: "bg-finance-savings/10 text-finance-savings border border-finance-savings/20",
    };

    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
          variants[variant],
          className
        )}
        {...props}
      />
    );
  },
);
Badge.displayName = "Badge";

export default Badge;

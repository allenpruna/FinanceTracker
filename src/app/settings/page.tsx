"use client";

export const dynamic = "force-dynamic";

import * as React from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { Moon, Sun, CreditCard, User, Bell, FileText, Trash2, RotateCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";

const profileSchema = z.object({
  full_name: z.string().min(1, "Full name is required"),
  preferred_currency: z.string().min(1, "Currency is required"),
  date_format: z.string().min(1, "Date format is required"),
  theme: z.enum(["light", "dark", "system"]),
  default_dashboard_period: z.string().min(1, "Dashboard period is required"),
  email_notifications: z.boolean(),
  push_notifications: z.boolean(),
});

export default function SettingsPage() {
  const router = useRouter();
  const { user, profile, signOut } = useAuth();
  const [saving, setSaving] = React.useState(false);
  const [theme, setTheme] = React.useState(profile?.theme || "system");

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile?.full_name || "",
      preferred_currency: profile?.preferred_currency || "PHP",
      date_format: profile?.date_format || "MM/DD/YYYY",
      theme: profile?.theme || "system",
      default_dashboard_period: profile?.default_dashboard_period || "this_month",
      email_notifications: profile?.email_notifications ?? true,
      push_notifications: profile?.push_notifications ?? true,
    },
  });

  React.useEffect(() => {
    if (theme === "dark") document.documentElement.classList.add("dark");
    else if (theme === "light") document.documentElement.classList.remove("dark");
  }, [theme]);

  async function updateProfile() {
    if (!user?.id) return;
    setSaving(true);
    try {
      const values = form.getValues();
      await supabase.from("profiles").upsert({
        id: user.id,
        full_name: values.full_name,
        preferred_currency: values.preferred_currency,
        date_format: values.date_format,
        theme: values.theme,
        default_dashboard_period: values.default_dashboard_period,
        email_notifications: values.email_notifications,
        push_notifications: values.push_notifications,
        updated_at: new Date().toISOString(),
      });
      setTheme(values.theme);
      alert("Settings saved successfully");
    } catch (err) {
      console.error(err);
      alert("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    if (confirm("Are you sure you want to delete your account? This will permanently delete all your financial data and cannot be undone.")) {
      await signOut();
      router.push("/auth/login");
    }
  }

  const currencies = [
    { code: "PHP", label: "Philippine Peso (₱)" },
    { code: "USD", label: "US Dollar ($)" },
    { code: "EUR", label: "Euro (€)" },
    { code: "JPY", label: "Japanese Yen (¥)" },
    { code: "GBP", label: "British Pound (£)" },
  ];

  const periods = [
    { value: "today", label: "Today" },
    { value: "this_week", label: "This Week" },
    { value: "this_month", label: "This Month" },
    { value: "this_year", label: "This Year" },
  ];

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your profile and application preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Update your personal information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={form.handleSubmit(updateProfile)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Full Name</label>
                <Input {...form.register("full_name")} />
                {form.formState.errors.full_name && (
                  <p className="text-sm text-destructive">{form.formState.errors.full_name.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Preferred Currency</label>
                <Select
                  value={form.getValues("preferred_currency")}
                  onValueChange={(val) => form.setValue("preferred_currency", val as string)}
                >
                  <Select.Trigger>
                    <Select.Value placeholder="Select currency" />
                  </Select.Trigger>
                  <Select.Content>
                    {currencies.map((c) => (
                      <Select.Item key={c.code} value={c.code}>
                        {c.label}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Date Format</label>
                <Select
                  value={form.getValues("date_format")}
                  onValueChange={(val) => form.setValue("date_format", val as string)}
                >
                  <Select.Trigger>
                    <Select.Value placeholder="Select format" />
                  </Select.Trigger>
                  <Select.Content>
                    <Select.Item value="MM/DD/YYYY">MM/DD/YYYY</Select.Item>
                    <Select.Item value="DD/MM/YYYY">DD/MM/YYYY</Select.Item>
                    <Select.Item value="YYYY-MM-DD">YYYY-MM-DD</Select.Item>
                  </Select.Content>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Theme Preference</label>
                <Select
                  value={form.getValues("theme")}
                  onValueChange={(val) => {
                    form.setValue("theme", val as any);
                    setTheme(val as any);
                  }}
                >
                  <Select.Trigger>
                    <Select.Value placeholder="Select theme" />
                  </Select.Trigger>
                  <Select.Content>
                    <Select.Item value="light">Light</Select.Item>
                    <Select.Item value="dark">Dark</Select.Item>
                    <Select.Item value="system">System</Select.Item>
                  </Select.Content>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Default Dashboard Period</label>
              <Select
                value={form.getValues("default_dashboard_period")}
                onValueChange={(val) => form.setValue("default_dashboard_period", val as string)}
              >
                <Select.Trigger>
                  <Select.Value placeholder="Select default period" />
                </Select.Trigger>
                <Select.Content>
                  {periods.map((p) => (
                    <Select.Item key={p.value} value={p.value}>{p.label}</Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center gap-3">
                <input
                  id="email_notifications"
                  type="checkbox"
                  className="rounded border-input border bg-background text-primary focus:ring-ring focus:ring-offset-0 disabled:opacity-50 peer h-4 w-4 shrink-0"
                  {...form.register("email_notifications")}
                />
                <label htmlFor="email_notifications" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Email Notifications
                </label>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="push_notifications"
                  type="checkbox"
                  className="rounded border-input border bg-background text-primary focus:ring-ring focus:ring-offset-0 disabled:opacity-50 peer h-4 w-4 shrink-0"
                  {...form.register("push_notifications")}
                />
                <label htmlFor="push_notifications" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Push Notifications
                </label>
              </div>
            </div>
            <Button type="submit" disabled={saving} className="w-auto">
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="mt-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Danger Zone</CardTitle>
            <CardDescription>Permanent actions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-foreground">Delete Account</h3>
                <p className="text-sm text-muted-foreground">
                  Permanently delete your account and all financial data. This action cannot be undone.
                </p>
              </div>
              <Button variant="destructive" onClick={deleteAccount}>
                <Trash2 className="h-4 w-4 mr-2" /> Delete Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

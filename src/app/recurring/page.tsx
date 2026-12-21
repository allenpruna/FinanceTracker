"use client";

export const dynamic = "force-dynamic";

import * as React from "react";
import { useRouter } from "next/navigation";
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
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  ToggleRight,
  ToggleLeft,
  Clock,
  Wallet,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const recurringSchema = z.object({
  title: z.string().min(1, "Title is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  type: z.enum(["income", "expense"]),
  category_id: z.string().min(1, "Please select a category"),
  account_id: z.string().min(1, "Please select an account"),
  frequency: z.enum(["daily", "weekly", "biweekly", "monthly", "yearly"]),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().optional(),
  next_date: z.string().min(1, "Next date is required"),
});

export default function RecurringPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [openForm, setOpenForm] = React.useState(false);
  const [editing, setEditing] = React.useState<any | null>(null);

  React.useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function fetchData() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [rRes, cRes, aRes] = await Promise.all([
        supabase.from("recurring_transactions").select("*").eq("user_id", user.id).order("next_date", { ascending: true }),
        supabase.from("categories").select("*").or("user_id.is.null,user_id.eq." + user.id),
        supabase.from("accounts").select("*").eq("user_id", user.id),
      ]);
      setItems(rRes.data || []);
      setCategories(cRes.data || []);
      setAccounts(aRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function saveRecurring(values: any) {
    if (!user?.id) return;
    const data = {
      user_id: user.id,
      title: values.title,
      amount: Math.round(values.amount * 100),
      type: values.type,
      category_id: values.category_id,
      account_id: values.account_id,
      frequency: values.frequency,
      start_date: values.start_date,
      end_date: values.end_date || null,
      next_date: values.next_date,
      is_enabled: true,
    };
    if (editing) {
      await supabase.from("recurring_transactions").update(data).eq("id", editing.id);
    } else {
      await supabase.from("recurring_transactions").insert(data);
    }
    setOpenForm(false);
    setEditing(null);
    fetchData();
  }

  async function toggleEnabled(id: string, current: boolean) {
    await supabase.from("recurring_transactions").update({ is_enabled: !current }).eq("id", id);
    fetchData();
  }

  async function deleteRecurring(id: string) {
    await supabase.from("recurring_transactions").delete().eq("id", id);
    fetchData();
  }

  const frequencyLabels: Record<string, string> = {
    daily: "Daily",
    weekly: "Weekly",
    biweekly: "Bi-weekly",
    monthly: "Monthly",
    yearly: "Yearly",
  };

  if (loading) return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Recurring Transactions</h1>
      <div className="animate-pulse h-32 w-64 bg-muted rounded-lg" />
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Recurring Transactions</h1>
          <p className="text-muted-foreground">Manage automatic income and expenses</p>
        </div>
        <Button onClick={() => setOpenForm(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Recurring
        </Button>
      </div>

      <div className="space-y-4">
        {items.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12 text-muted-foreground">
              <RefreshCw className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No recurring transactions set up.</p>
              <Button onClick={() => setOpenForm(true)} className="mt-4">
                Add your first recurring transaction
              </Button>
            </CardContent>
          </Card>
        ) : (
          items.map((item) => {
            const cat = categories.find((c) => c.id === item.category_id);
            const acc = accounts.find((a) => a.id === item.account_id);
            return (
              <Card key={item.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <RefreshCw className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
                      <CardDescription className="text-xs">
                        {cat?.name || "Uncategorized"} • {acc?.name || "No account"} • {frequencyLabels[item.frequency]}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-lg font-bold ${item.type === "income" ? "text-finance-income" : "text-finance-expense"}`}>
                      {item.type === "income" ? "+" : "-"} {formatCurrency(item.amount)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Next: {formatDate(item.next_date)}
                    </div>
                  </div>
                </CardHeader>
                <CardFooter className="flex items-center justify-between pt-4">
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-medium ${item.is_enabled ? "text-finance-income" : "text-muted-foreground"}`}>
                      {item.is_enabled ? "Enabled" : "Disabled"}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleEnabled(item.id, item.is_enabled)}
                    >
                      {item.is_enabled ? (
                        <ToggleRight className="h-3 w-3" />
                      ) : (
                        <ToggleLeft className="h-3 w-3" />
                      )}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => { setEditing(item); setOpenForm(true); }}>
                      <Edit2 className="h-3 w-3 mr-1" /> Edit
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => deleteRecurring(item.id)}>
                      <Trash2 className="h-3 w-3 mr-1" /> Delete
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      <RecurringForm
        open={openForm}
        onClose={() => setOpenForm(false)}
        onSuccess={saveRecurring}
        initialData={editing}
        categories={categories}
        accounts={accounts}
      />
    </div>
  );
}

interface RecurringFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (values: any) => void;
  initialData: any | null;
  categories: any[];
  accounts: any[];
}

function RecurringForm({
  open,
  onClose,
  onSuccess,
  initialData,
  categories,
  accounts,
}: RecurringFormProps) {
  const form = useForm<z.infer<typeof recurringSchema>>({
    resolver: zodResolver(recurringSchema),
    defaultValues: {
      title: initialData?.title || "",
      amount: initialData ? initialData.amount / 100 : 0,
      type: initialData?.type || "expense",
      category_id: initialData?.category_id || "",
      account_id: initialData?.account_id || "",
      frequency: initialData?.frequency || "monthly",
      start_date: initialData?.start_date || new Date().toISOString().split("T")[0],
      end_date: initialData?.end_date || "",
      next_date: initialData?.next_date || new Date().toISOString().split("T")[0],
    },
  });

  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (data: any) => {
    setSaving(true);
    try {
      await onSuccess(data);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <Card className="w-[520px] mx-4">
        <CardHeader>
          <CardTitle>
            {initialData ? "Edit Recurring" : "Add Recurring Transaction"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" placeholder="e.g. Monthly Salary, Netflix" {...form.register("title")} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (₱)</Label>
                <Input id="amount" type="number" step="0.01" placeholder="0.00" {...form.register("amount")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select id="type" value={form.getValues("type")} onValueChange={(val) => form.setValue("type", val as any)}>
                  <Select.Trigger>
                    <Select.Value placeholder="Select type" />
                  </Select.Trigger>
                  <Select.Content>
                    <Select.Item value="income">Income</Select.Item>
                    <Select.Item value="expense">Expense</Select.Item>
                  </Select.Content>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category_id">Category</Label>
                <Select id="category_id" value={form.getValues("category_id")} onValueChange={(val) => form.setValue("category_id", val as string)}>
                  <Select.Trigger>
                    <Select.Value placeholder="Select category" />
                  </Select.Trigger>
                  <Select.Content>
                    {categories.map((c) => (
                      <Select.Item key={c.id} value={c.id}>{c.name}</Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="account_id">Account</Label>
                <Select id="account_id" value={form.getValues("account_id")} onValueChange={(val) => form.setValue("account_id", val as string)}>
                  <Select.Trigger>
                    <Select.Value placeholder="Select account" />
                  </Select.Trigger>
                  <Select.Content>
                    {accounts.map((a) => (
                      <Select.Item key={a.id} value={a.id}>{a.name}</Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="frequency">Frequency</Label>
                <Select id="frequency" value={form.getValues("frequency")} onValueChange={(val) => form.setValue("frequency", val as any)}>
                  <Select.Trigger>
                    <Select.Value placeholder="Select frequency" />
                  </Select.Trigger>
                  <Select.Content>
                    <Select.Item value="daily">Daily</Select.Item>
                    <Select.Item value="weekly">Weekly</Select.Item>
                    <Select.Item value="biweekly">Bi-weekly</Select.Item>
                    <Select.Item value="monthly">Monthly</Select.Item>
                    <Select.Item value="yearly">Yearly</Select.Item>
                  </Select.Content>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="start_date">Start Date</Label>
                <Input id="start_date" type="date" {...form.register("start_date")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="end_date">End Date (optional)</Label>
                <Input id="end_date" type="date" {...form.register("end_date")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="next_date">Next Scheduled Date</Label>
                <Input id="next_date" type="date" {...form.register("next_date")} />
              </div>
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="recurring-form" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update" : "Add Recurring"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}



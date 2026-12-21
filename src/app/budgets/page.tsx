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
  PiggyBank,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const budgetSchema = z.object({
  category_id: z.string().min(1, "Please select a category"),
  amount: z.coerce.number().positive("Amount must be positive"),
  month: z.string().min(1, "Month is required"),
});

export default function BudgetsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [budgets, setBudgets] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [transactions, setTransactions] = React.useState<any[]>([]);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [openForm, setOpenForm] = React.useState(false);
  const [editing, setEditing] = React.useState<any | null>(null);
  const [month, setMonth] = React.useState(
    new Date().toISOString().split("T")[0].substring(0, 7)
  );

  React.useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, month]);

  async function fetchData() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [bRes, cRes, tRes, aRes] = await Promise.all([
        supabase.from("budgets").select("*").eq("user_id", user.id).eq("month", month),
        supabase.from("categories").select("*").eq("type", "expense").or("user_id.is.null,user_id.eq." + user.id),
        supabase.from("transactions").select("*, categories(name)").eq("user_id", user.id),
        supabase.from("accounts").select("*").eq("user_id", user.id),
      ]);
      setBudgets(bRes.data || []);
      setCategories(cRes.data || []);
      setTransactions((tRes.data || []).filter((t: any) => t.date.startsWith(month)));
      setAccounts(aRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const getSpending = (categoryId: string) =>
    transactions
      .filter((t: any) => t.type === "expense" && t.category_id === categoryId)
      .reduce((s, t) => s + t.amount, 0);

  async function saveBudget(values: any) {
    if (!user?.id) return;
    const data = {
      user_id: user.id,
      category_id: values.category_id,
      amount: Math.round(values.amount * 100),
      month,
    };
    if (editing) {
      await supabase.from("budgets").update(data).eq("id", editing.id);
    } else {
      await supabase.from("budgets").insert(data);
    }
    setOpenForm(false);
    setEditing(null);
    fetchData();
  }

  async function deleteBudget(id: string) {
    await supabase.from("budgets").delete().eq("id", id);
    fetchData();
  }

  if (loading) return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Budgets</h1>
      <div className="animate-pulse h-32 w-64 bg-muted rounded-lg" />
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Budgets</h1>
          <p className="text-muted-foreground">Manage your monthly spending limits</p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={month}
            onValueChange={(val) => {
              setMonth(val as string);
            }}
          >
            <Select.Trigger className="w-48">
              <Select.Value placeholder={month} />
            </Select.Trigger>
            <Select.Content>
              {[1, 2, 3, 4, 5, 6].map((offset) => {
                const d = new Date();
                d.setMonth(d.getMonth() - 3 + offset);
                const key = d.toISOString().substring(0, 7);
                return (
                  <Select.Item key={key} value={key}>
                    {d.toLocaleDateString("en-PH", { year: "numeric", month: "long" })}
                  </Select.Item>
                );
              })}
            </Select.Content>
          </Select>
          <Button onClick={() => setOpenForm(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Budget
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {budgets.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12 text-muted-foreground">
              <PiggyBank className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No budgets set for this month.</p>
              <Button onClick={() => setOpenForm(true)} className="mt-4">
                Add your first budget
              </Button>
            </CardContent>
          </Card>
        ) : (
          budgets.map((budget) => {
            const cat = categories.find((c) => c.id === budget.category_id);
            const spent = getSpending(budget.category_id);
            const remaining = budget.amount - spent;
            const percent = Math.min(100, (spent / budget.amount) * 100);
            const isExceeded = spent > budget.amount;
            const isWarning = spent > budget.amount * 0.8 && !isExceeded;

            return (
              <Card key={budget.id} className="border-l-4 border-l-transparent">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-finance-expense/10 flex items-center justify-center text-finance-expense">
                      <PiggyBank className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm">{cat?.name || "Category"}</CardTitle>
                      <CardDescription className="text-xs">
                        Monthly spending limit
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-end gap-2">
                    <span className={`text-xl font-bold ${isExceeded ? "text-finance-expense" : "text-foreground"}`}>
                      {formatCurrency(remaining)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="w-full bg-muted rounded-full h-2.5 mb-3">
                    <div
                      className={`h-2.5 rounded-full transition-all duration-500 ${
                        isExceeded
                          ? "bg-finance-expense"
                          : isWarning
                          ? "bg-finance-warning"
                          : "bg-finance-income"
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Spent</span>
                    <span className={`font-medium ${isExceeded ? "text-finance-expense" : ""}`}>
                      {formatCurrency(spent)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs mt-1">
                    <span className="text-muted-foreground">Limit</span>
                    <span className="font-medium">{formatCurrency(budget.amount)}</span>
                  </div>
                  {isExceeded && (
                    <div className="mt-2 flex items-center gap-1 text-sm text-finance-expense">
                      <AlertTriangle className="h-3 w-3" />
                      Budget exceeded
                    </div>
                  )}
                  {isWarning && (
                    <div className="mt-2 flex items-center gap-1 text-sm text-finance-warning">
                      <Clock className="h-3 w-3" />
                      Approaching budget limit
                    </div>
                  )}
                </CardContent>
                <CardFooter>
                  <Button variant="outline" size="sm" onClick={() => { setEditing(budget); setOpenForm(true); }}>
                    <Edit2 className="h-3 w-3 mr-1" /> Edit
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => deleteBudget(budget.id)}>
                    <Trash2 className="h-3 w-3 mr-1" /> Delete
                  </Button>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      <BudgetForm
        open={openForm}
        onClose={() => setOpenForm(false)}
        onSuccess={fetchData}
        initialData={editing}
        categories={categories.filter((c) => c.type === "expense")}
        onSubmit={saveBudget}
      />
    </div>
  );
}

interface BudgetFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (values: any) => void;
  initialData: any | null;
  categories: any[];
  onSubmit: (values: any) => void;
}

function BudgetForm({
  open,
  onClose,
  onSuccess,
  initialData,
  categories,
  onSubmit,
}: BudgetFormProps) {
  const form = useForm<z.infer<typeof budgetSchema>>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      category_id: initialData?.category_id || "",
      amount: initialData ? initialData.amount / 100 : 0,
      month: initialData?.month || new Date().toISOString().substring(0, 7),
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
      <Card className="w-[450px] mx-4">
        <CardHeader>
          <CardTitle>
            {initialData ? "Edit Budget" : "Set Budget"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="category_id">Category</Label>
              <Select
                id="category_id"
                value={form.getValues("category_id")}
                onValueChange={(val) => form.setValue("category_id", val as string)}
              >
                <Select.Trigger>
                  <Select.Value placeholder="Select expense category" />
                </Select.Trigger>
                <Select.Content>
                  {categories.map((c) => (
                    <Select.Item key={c.id} value={c.id}>
                      {c.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Monthly Limit (₱)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                {...form.register("amount")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="month">Month</Label>
              <Input id="month" type="month" {...form.register("month")} />
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="budget-form" disabled={saving}>
            {saving ? "Saving..." : "Save Budget"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}



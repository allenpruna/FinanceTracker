"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import { Transaction } from "@/types";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const transactionSchema = z.object({
  title: z.string().min(1, "Title is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  type: z.enum(["income", "expense"]),
  category_id: z.string().min(1, "Please select a category"),
  account_id: z.string().min(1, "Please select an account"),
  payment_method: z.string().min(1, "Payment method is required"),
  date: z.string().min(1, "Date is required"),
  description: z.string().optional(),
});

interface TransactionFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData: Transaction | null;
  categories: any[];
  accounts: any[];
}

export function TransactionForm({
  open,
  onClose,
  onSuccess,
  initialData,
  categories,
  accounts,
}: TransactionFormProps) {
  const { user } = useAuth();
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const form = useForm<z.infer<typeof transactionSchema>>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      title: initialData?.title || "",
      amount: initialData ? initialData.amount / 100 : 0,
      type: initialData?.type || "expense",
      category_id: initialData?.category_id || "",
      account_id: initialData?.account_id || "",
      payment_method: initialData?.payment_method || "",
      date: initialData?.date || new Date().toISOString().split("T")[0],
      description: initialData?.description || "",
    },
  });

  React.useEffect(() => {
    setError(null);
  }, [open]);

  const onSubmit = async (data: any) => {
    if (!user?.id) return;
    setSaving(true);
    setError(null);
    try {
      const txData = {
        user_id: user.id,
        title: data.title,
        amount: Math.round(data.amount * 100),
        type: data.type,
        category_id: data.category_id,
        account_id: data.account_id,
        payment_method: data.payment_method,
        date: data.date,
        description: data.description || null,
        tags: [],
      };

      const result = initialData
        ? await supabase.from("transactions").update(txData).eq("id", initialData.id)
        : await supabase.from("transactions").insert(txData);

      if (result.error) {
        setError(result.error.message);
        return;
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save transaction");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <Card className="w-[500px] mx-4">
        <CardHeader>
          <CardTitle>
            {initialData ? "Edit Transaction" : "Add Transaction"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form id="tx-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="e.g. Grocery shopping"
                  {...form.register("title")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select
                  id="type"
                  value={form.getValues("type")}
                  onValueChange={(val) => form.setValue("type", val as "income" | "expense")}
                >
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
                <Label htmlFor="amount">Amount (₱)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...form.register("amount")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category_id">Category</Label>
                <Select
                  id="category_id"
                  value={form.getValues("category_id")}
                  onValueChange={(val) => form.setValue("category_id", val as string)}
                >
                  <Select.Trigger>
                    <Select.Value placeholder="Select category" />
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
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account_id">Account</Label>
                <Select
                  id="account_id"
                  value={form.getValues("account_id")}
                  onValueChange={(val) => form.setValue("account_id", val as string)}
                >
                  <Select.Trigger>
                    <Select.Value placeholder="Select account" />
                  </Select.Trigger>
                  <Select.Content>
                    {accounts.map((a) => (
                      <Select.Item key={a.id} value={a.id}>
                        {a.name}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_method">Payment Method</Label>
                <Input
                  id="payment_method"
                  placeholder="Cash, GCash, Bank..."
                  {...form.register("payment_method")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...form.register("date")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input id="description" placeholder="Optional description" {...form.register("description")} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </form>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="tx-form" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update" : "Add Transaction"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export default TransactionForm;
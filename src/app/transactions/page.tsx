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
  Search,
  Plus,
  Filter,
  Trash2,
  Edit2,
  Calendar,
  Tag,
  Wallet,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Transaction, TransactionType, TransactionFilters } from "@/types";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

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

export default function TransactionsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [filters, setFilters] = React.useState<TransactionFilters>({});
  const [search, setSearch] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [openForm, setOpenForm] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<Transaction | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, filters, search]);

  async function fetchData() {
    if (!user?.id) return;
    setLoading(true);
    try {
      let query = supabase
        .from("transactions")
        .select("*, categories(name, color, icon, type), accounts(name)")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });

      if (filters.type) {
        query = query.eq("type", filters.type);
      }
      if (filters.category_id) {
        query = query.eq("category_id", filters.category_id);
      }
      if (filters.date_from) {
        query = query.gte("date", filters.date_from);
      }
      if (filters.date_to) {
        query = query.lte("date", filters.date_to);
      }

      const [txRes, catRes, accRes] = await Promise.all([
        query,
        supabase.from("categories").select("*").or("user_id.is.null,user_id.eq." + user.id),
        supabase.from("accounts").select("*").eq("user_id", user.id),
      ]);

      const data = (txRes.data || []).map((t: any) => ({
        ...t,
        category: t.categories,
        account: t.accounts,
      }));

      setTransactions(data);
      setCategories(catRes.data || []);
      setAccounts(accRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filtered = transactions.filter((tx) => {
    if (search && !tx.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalIncome = filtered
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = filtered
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  async function deleteTransaction(id: string) {
    setDeletingId(id);
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    setDeletingId(null);
    if (!error) {
      fetchData();
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Transactions</h1>
          <p className="text-muted-foreground">
            Manage your income and expenses
          </p>
        </div>
        <Button onClick={() => setOpenForm(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Transaction
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Total Income</CardTitle>
            <div className="text-xl font-bold text-finance-income">
              {formatCurrency(totalIncome)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Total Expenses</CardTitle>
            <div className="text-xl font-bold text-finance-expense">
              {formatCurrency(totalExpenses)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Net Cash Flow</CardTitle>
            <div className={`text-xl font-bold ${totalIncome >= totalExpenses ? "text-finance-income" : "text-finance-expense"}`}>
              {formatCurrency(totalIncome - totalExpenses)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Transaction Count</CardTitle>
            <div className="text-xl font-bold">{filtered.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 mb-6">
        <div className="flex-1 lg:w-1/3">
          <Card>
            <CardHeader>
              <CardTitle>Filters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Search</label>
                <Input
                  placeholder="Search transactions..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  leftIcon={<Search className="h-4 w-4" />}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <Select
                  value={filters.type || ""}
                  onValueChange={(val) =>
                    setFilters({ ...filters, type: (val || undefined) as TransactionType | undefined })
                  }
                >
                  <Select.Trigger className="w-full">
                    <Select.Value placeholder="All types" />
                  </Select.Trigger>
                  <Select.Content>
                    <Select.Item value="income">Income</Select.Item>
                    <Select.Item value="expense">Expense</Select.Item>
                  </Select.Content>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Select
                  value={filters.category_id || ""}
                  onValueChange={(val) =>
                    setFilters({ ...filters, category_id: val || undefined })
                  }
                >
                  <Select.Trigger className="w-full">
                    <Select.Value placeholder="All categories" />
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
                <label className="text-sm font-medium">Date Range</label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="date"
                    value={filters.date_from || ""}
                    onChange={(e) =>
                      setFilters({ ...filters, date_from: e.target.value || undefined })
                    }
                  />
                  <Input
                    type="date"
                    value={filters.date_to || ""}
                    onChange={(e) =>
                      setFilters({ ...filters, date_to: e.target.value || undefined })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex-1">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-input text-left text-muted-foreground">
                  <th className="pb-3 font-medium">Transaction</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Account</th>
                  <th className="pb-3 font-medium text-right">Amount</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-muted-foreground">
                      No transactions found
                    </td>
                  </tr>
                ) : (
                  filtered.map((tx) => (
                    <tr key={tx.id} className="border-b border-input hover:bg-accent/50 transition-colors">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            {tx.type === "income" ? (
                              <Wallet className="h-4 w-4" />
                            ) : (
                              <Tag className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{tx.title}</p>
                            {tx.description && (
                              <p className="text-xs text-muted-foreground">
                                {tx.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4">
                        <Badge variant={tx.type === "income" ? "income" : "expense"}>
                          {tx.category?.name || "Uncategorized"}
                        </Badge>
                      </td>
                      <td className="py-4">{tx.account?.name || "N/A"}</td>
                      <td className="py-4 text-right">
                        <span className={`font-medium ${tx.type === "income" ? "text-finance-income" : "text-finance-expense"}`}>
                          {tx.type === "income" ? "+" : "-"}
                          {formatCurrency(tx.amount)}
                        </span>
                      </td>
                      <td className="py-4">{formatDate(tx.date)}</td>
                      <td className="py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingTx(tx);
                              setOpenForm(true);
                            }}
                            disabled={deletingId === tx.id}
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeletingId(tx.id)}
                            disabled={deletingId === tx.id}
                          >
                            {deletingId === tx.id ? "Deleting..." : (
                              <Trash2 className="h-3 w-3" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <TransactionForm
        open={openForm}
        onClose={() => setOpenForm(false)}
        onSuccess={fetchData}
        initialData={editingTx}
        categories={categories}
        accounts={accounts}
      />

      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <Card className="w-[400px]">
            <CardHeader>
              <CardTitle>Delete Transaction</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Are you sure you want to delete this transaction? This cannot be undone.</p>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeletingId(null)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={() => deleteTransaction(deletingId!)}>
                Delete
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  );
}

interface TransactionFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData: Transaction | null;
  categories: any[];
  accounts: any[];
}

function TransactionForm({
  open,
  onClose,
  onSuccess,
  initialData,
  categories,
  accounts,
}: TransactionFormProps) {
  const { user } = useAuth();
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

  const [saving, setSaving] = React.useState(false);

  const onSubmit = async (data: any) => {
    if (!user?.id) return;
    setSaving(true);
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

      if (initialData) {
        await supabase
          .from("transactions")
          .update(txData)
          .eq("id", initialData.id);
      } else {
        await supabase.from("transactions").insert(txData);
      }

      onSuccess();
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
      <Card className="w-[500px] mx-4">
        <CardHeader>
          <CardTitle>
            {initialData ? "Edit Transaction" : "Add Transaction"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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

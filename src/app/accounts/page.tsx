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
  CreditCard,
  Wallet,
  Building2,
  PiggyBank,
  ArrowRight,
  Send,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const accountSchema = z.object({
  name: z.string().min(1, "Account name is required"),
  type: z.enum(["cash", "bank", "ewallet", "savings"]),
  balance: z.coerce.number().nonnegative("Balance must be positive"),
  currency: z.string().min(1, "Currency is required"),
});

const transferSchema = z.object({
  from_account_id: z.string().min(1, "Select source account"),
  to_account_id: z.string().min(1, "Select destination account"),
  amount: z.coerce.number().positive("Amount must be positive"),
  date: z.string().min(1, "Date is required"),
  description: z.string().optional(),
});

export default function AccountsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [openAccountForm, setOpenAccountForm] = React.useState(false);
  const [openTransferForm, setOpenTransferForm] = React.useState(false);
  const [editingAccount, setEditingAccount] = React.useState<any | null>(null);

  React.useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function fetchData() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [aRes] = await Promise.all([
        supabase.from("accounts").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      setAccounts(aRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function saveAccount(values: any) {
    if (!user?.id) return;
    const data = {
      user_id: user.id,
      name: values.name,
      type: values.type,
      balance: Math.round(values.balance * 100),
      currency: values.currency,
    };
    if (editingAccount) {
      await supabase.from("accounts").update(data).eq("id", editingAccount.id);
    } else {
      await supabase.from("accounts").insert(data);
    }
    setOpenAccountForm(false);
    setEditingAccount(null);
    fetchData();
  }

  async function deleteAccount(id: string) {
    await supabase.from("accounts").delete().eq("id", id);
    fetchData();
  }

  async function saveTransfer(values: any) {
    if (!user?.id) return;
    const fromAccount = accounts.find((a) => a.id === values.from_account_id);
    const toAccount = accounts.find((a) => a.id === values.to_account_id);
    const amountCents = Math.round(values.amount * 100);

    if (!fromAccount || fromAccount.balance < amountCents) {
      alert("Insufficient balance in source account");
      return;
    }

    const { error } = await supabase.from("transfers").insert({
      user_id: user.id,
      from_account_id: values.from_account_id,
      to_account_id: values.to_account_id,
      amount: amountCents,
      date: values.date,
      description: values.description || null,
    });

    if (!error) {
      await supabase
        .from("accounts")
        .update({ balance: fromAccount.balance - amountCents })
        .eq("id", values.from_account_id);
      await supabase
        .from("accounts")
        .update({ balance: toAccount!.balance + amountCents })
        .eq("id", values.to_account_id);
      setOpenTransferForm(false);
      fetchData();
    }
  }

  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);

  if (loading) return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Accounts</h1>
      <div className="animate-pulse h-32 w-64 bg-muted rounded-lg" />
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Accounts</h1>
          <p className="text-muted-foreground">Organize your money across accounts</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setOpenTransferForm(true)}>
            <Send className="h-4 w-4 mr-2" /> Transfer
          </Button>
          <Button onClick={() => setOpenAccountForm(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Account
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Total Balance</h2>
            <p className="text-muted-foreground text-sm">All accounts</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-finance-savings">
              {formatCurrency(totalBalance)}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4 mt-6">
        {accounts.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12 text-muted-foreground">
              <CreditCard className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No accounts yet.</p>
              <Button onClick={() => setOpenAccountForm(true)} className="mt-4">
                Add your first account
              </Button>
            </CardContent>
          </Card>
        ) : (
          accounts.map((account) => {
            const typeIcons: Record<string, any> = {
              cash: Wallet,
              bank: Building2,
              ewallet: CreditCard,
              savings: PiggyBank,
            };
            const Icon = typeIcons[account.type] || CreditCard;
            return (
              <Card key={account.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-medium">{account.name}</CardTitle>
                      <CardDescription className="text-xs capitalize">
                        {account.type} • {account.currency}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">
                      {formatCurrency(account.balance)}
                    </div>
                  </div>
                </CardHeader>
                <CardFooter className="flex items-center justify-between pt-4">
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setEditingAccount(account); setOpenAccountForm(true); }}>
                      <Edit2 className="h-3 w-3 mr-1" /> Edit
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => deleteAccount(account.id)}>
                      <Trash2 className="h-3 w-3 mr-1" /> Delete
                    </Button>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setOpenTransferForm(true)}>
                    Transfer <ArrowRight className="h-3 w-3 ml-1" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      <AccountForm
        open={openAccountForm}
        onClose={() => setOpenAccountForm(false)}
        onSuccess={saveAccount}
        initialData={editingAccount}
      />

      <TransferForm
        open={openTransferForm}
        onClose={() => setOpenTransferForm(false)}
        onSuccess={saveTransfer}
        accounts={accounts}
      />
    </div>
  );
}

interface AccountFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (values: any) => void;
  initialData: any | null;
}

function AccountForm({
  open,
  onClose,
  onSuccess,
  initialData,
}: AccountFormProps) {
  const form = useForm<z.infer<typeof accountSchema>>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: initialData?.name || "",
      type: initialData?.type || "cash",
      balance: initialData ? initialData.balance / 100 : 0,
      currency: initialData?.currency || "PHP",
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
            {initialData ? "Edit Account" : "Add Account"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Account Name</Label>
              <Input id="name" placeholder="e.g. BPI Savings, GCash" {...form.register("name")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Account Type</Label>
              <Select
                id="type"
                value={form.getValues("type")}
                onValueChange={(val) => form.setValue("type", val as any)}
              >
                <Select.Trigger>
                  <Select.Value placeholder="Select type" />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="cash">Cash</Select.Item>
                  <Select.Item value="bank">Bank Account</Select.Item>
                  <Select.Item value="ewallet">E-Wallet (GCash/Maya)</Select.Item>
                  <Select.Item value="savings">Savings Account</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="balance">Initial Balance (₱)</Label>
              <Input id="balance" type="number" step="0.01" placeholder="0.00" {...form.register("balance")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" value="PHP" {...form.register("currency")} />
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="account-form" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update Account" : "Add Account"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

interface TransferFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (values: any) => void;
  accounts: any[];
}

function TransferForm({
  open,
  onClose,
  onSuccess,
  accounts,
}: TransferFormProps) {
  const form = useForm<z.infer<typeof transferSchema>>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      from_account_id: "",
      to_account_id: "",
      amount: 0,
      date: new Date().toISOString().split("T")[0],
      description: "",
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
      <Card className="w-[480px] mx-4">
        <CardHeader>
          <CardTitle>Transfer Money</CardTitle>
          <CardDescription>Move funds between accounts</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="from_account_id">From Account</Label>
              <Select
                id="from_account_id"
                value={form.getValues("from_account_id")}
                onValueChange={(val) => form.setValue("from_account_id", val as string)}
              >
                <Select.Trigger>
                  <Select.Value placeholder="Select source account" />
                </Select.Trigger>
                <Select.Content>
                  {accounts.map((a) => (
                    <Select.Item key={a.id} value={a.id}>
                      {a.name} ({formatCurrency(a.balance)})
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="to_account_id">To Account</Label>
              <Select
                id="to_account_id"
                value={form.getValues("to_account_id")}
                onValueChange={(val) => form.setValue("to_account_id", val as string)}
              >
                <Select.Trigger>
                  <Select.Value placeholder="Select destination account" />
                </Select.Trigger>
                <Select.Content>
                  {accounts.map((a) => (
                    <Select.Item key={a.id} value={a.id}>
                      {a.name} ({formatCurrency(a.balance)})
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (₱)</Label>
              <Input id="amount" type="number" step="0.01" placeholder="0.00" {...form.register("amount")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...form.register("date")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input id="description" placeholder="Reason for transfer" {...form.register("description")} />
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="transfer-form" disabled={saving}>
            {saving ? "Transferring..." : "Transfer"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

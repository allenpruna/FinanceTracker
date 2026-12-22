"use client";

export const dynamic = "force-dynamic";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { Button } from "@/components/ui/button";

export default function AddTransactionPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [categories, setCategories] = React.useState<any[]>([]);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!user?.id) return;
    let active = true;

    (async () => {
      setLoading(true);
      const [catRes, accRes] = await Promise.all([
        supabase.from("categories").select("*").or("user_id.is.null,user_id.eq." + user.id),
        supabase.from("accounts").select("*").eq("user_id", user.id),
      ]);
      if (!active) return;
      setCategories(catRes.data || []);
      setAccounts(accRes.data || []);
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [user?.id]);

  if (loading) {
    return (
      <div className="p-6">
        <div className="h-8 w-48 rounded bg-muted animate-pulse" />
        <div className="mt-6 h-[420px] rounded-xl border border-input bg-card" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/transactions")}>
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to transactions
      </Button>

      <h1 className="text-2xl font-bold mt-4">Add Transaction</h1>
      <p className="text-muted-foreground">Record a new income or expense.</p>

      {accounts.length === 0 ? (
        <div className="mt-6 rounded-xl border border-input bg-card p-6 text-center">
          <p className="font-medium">No accounts yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Add an account before recording a transaction.
          </p>
          <Link href="/accounts" className="inline-flex mt-4">
            <Button variant="outline" size="sm">
              Go to Accounts
            </Button>
          </Link>
        </div>
      ) : (
        <TransactionForm
          open
          onClose={() => router.push("/transactions")}
          onSuccess={() => router.push("/transactions")}
          initialData={null}
          categories={categories}
          accounts={accounts}
        />
      )}
    </div>
  );
}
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
import {
  DollarSign,
  TrendingDown,
  TrendingUp,
  Clock,
  Percent,
  Plus,
  PiggyBank,
} from "lucide-react";
import { formatCurrency, formatDate, getDateRange, getPeriodLabel } from "@/lib/utils";
import { Transaction, Category } from "@/types";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

interface DashboardPeriod {
  value: string;
  label: string;
}

const PERIODS: DashboardPeriod[] = [
  { value: "today", label: "Today" },
  { value: "this_week", label: "This Week" },
  { value: "this_month", label: "This Month" },
  { value: "this_year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [period, setPeriod] = React.useState<DashboardPeriod>(PERIODS[2]);
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);

  const dateRange = getDateRange(period.value);

  React.useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period.value, user?.id]);

  async function fetchData() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const start = dateRange.start.toISOString().split("T")[0];
      const end = dateRange.end.toISOString().split("T")[0];

      const [txRes, catRes] = await Promise.all([
        supabase
          .from("transactions")
          .select("*, categories(name, color, icon, type)")
          .eq("user_id", user.id)
          .gte("date", start)
          .lte("date", end)
          .order("date", { ascending: false }),
        supabase.from("categories").select("*").eq("is_default", true),
      ]);

      setTransactions((txRes.data || []).map((t: any) => ({
        ...t,
        category: t.categories,
      })));
      setCategories(catRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalBalance = totalIncome - totalExpenses;

  const incomeByCategory = transactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => {
      const catName = t.category?.name || "Uncategorized";
      acc[catName] = (acc[catName] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const expenseByCategory = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => {
      const catName = t.category?.name || "Uncategorized";
      acc[catName] = (acc[catName] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const recentTransactions = transactions.slice(0, 5);

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-4 mb-6">
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <Button onClick={() => router.push("/transactions/add")}>
            <Plus className="h-4 w-4 mr-2" /> Add Transaction
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            {getPeriodLabel(period.value)} overview
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPeriod(PERIODS.find(p => p.value === period.value)!)} disabled>
            {getPeriodLabel(period.value)}
          </Button>
          <Button onClick={() => router.push("/transactions/add")}>
            <Plus className="h-4 w-4 mr-2" /> Add Transaction
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <StatCard
          title="Total Balance"
          value={formatCurrency(totalBalance)}
          icon={DollarSign}
          trend={totalBalance >= 0 ? "up" : "down"}
          trendValue={Math.abs(totalBalance)}
        />
        <StatCard
          title="Total Income"
          value={formatCurrency(totalIncome)}
          icon={TrendingUp}
          trend="up"
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(totalExpenses)}
          icon={TrendingDown}
          trend="down"
        />
        <StatCard
          title="Remaining Budget"
          value={formatCurrency(Math.max(0, totalBalance))}
          icon={Percent}
          trend="up"
        />
        <StatCard
          title="Savings"
          value={formatCurrency(totalBalance)}
          icon={PiggyBank}
          trend="up"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Income vs Expense</CardTitle>
              <CardDescription>Monthly comparison</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[
                    { name: "Income", value: totalIncome },
                    { name: "Expense", value: totalExpenses },
                  ]}>
                    <Tooltip />
                    <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="value" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Cell className={cx("")} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Expense Breakdown by Category</CardTitle>
              <CardDescription>Where your money goes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip />
                    <Pie
                      data={Object.entries(expenseByCategory).map(([name, value]) => ({
                        name,
                        value,
                      }))}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      labelLine={false}
                    >
                      {Object.keys(expenseByCategory).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest activity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentTransactions.length > 0 ? (
                  recentTransactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg border border-input bg-background/50">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                          {tx.type === "income" ? (
                            <DollarSign className="h-4 w-4" />
                          ) : (
                            <Clock className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{tx.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {tx.category?.name || "Uncategorized"} • {formatDate(tx.date)}
                          </p>
                        </div>
                      </div>
                      <span className={`font-medium ${tx.type === "income" ? "text-finance-income" : "text-finance-expense"}`}>
                        {tx.type === "income" ? "+" : "-"} {formatCurrency(tx.amount)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No recent transactions
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" size="sm" onClick={() => router.push("/transactions")} className="w-full">
                View all transactions
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

function cx(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendValue,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  trend?: "up" | "down";
  trendValue?: number;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {trend && trendValue !== undefined && (
          <div className="text-xs mt-1">
            {trend === "up" ? (
              <span className="text-finance-income flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> {trendValue}
              </span>
            ) : (
              <span className="text-finance-expense flex items-center gap-1">
                <TrendingDown className="h-3 w-3" /> {trendValue}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SkeletonCard() {
  return (
    <Card>
      <CardContent className="h-24 flex flex-col justify-between">
        <div className="h-4 w-24 rounded bg-muted animate-pulse" />
        <div className="flex justify-between">
          <div className="h-6 w-32 rounded bg-muted animate-pulse" />
          <div className="h-6 w-12 rounded bg-muted animate-pulse" />
        </div>
      </CardContent>
    </Card>
  );
}

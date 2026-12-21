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
import { Download, FileText, Clock } from "lucide-react";
import { formatCurrency, formatDate, getDateRange } from "@/lib/utils";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

interface ReportPeriod {
  value: string;
  label: string;
}

const PERIODS: ReportPeriod[] = [
  { value: "this_month", label: "This Month" },
  { value: "this_year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const [period, setPeriod] = React.useState<ReportPeriod>(PERIODS[0]);
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [transactions, setTransactions] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period.value, dateFrom, dateTo, user?.id]);

  async function fetchData() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const range = period.value === "custom" && dateFrom && dateTo
        ? { start: dateFrom, end: dateTo }
        : getDateRange(period.value);

      const start = typeof range.start === "string" ? range.start : range.start.toISOString().split("T")[0];
      const end = typeof range.end === "string" ? range.end : range.end.toISOString().split("T")[0];

      const { data } = await supabase
        .from("transactions")
        .select("*, categories(name, type)")
        .eq("user_id", user.id)
        .gte("date", start)
        .lte("date", end)
        .order("date", { ascending: true });

      setTransactions(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const monthlyData = React.useMemo(() => {
    const map: Record<string, { income: number; expense: number }> = {};
    transactions.forEach((t) => {
      const month = t.date.substring(0, 7);
      if (!map[month]) map[month] = { income: 0, expense: 0 };
      if (t.type === "income") map[month].income += t.amount;
      else map[month].expense += t.amount;
    });
    return Object.entries(map).map(([month, vals]) => ({
      month,
      income: vals.income,
      expense: vals.expense,
    }));
  }, [transactions]);

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const netCashFlow = totalIncome - totalExpenses;

  const expenseByCategory = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => {
      const name = t.categories?.name || "Uncategorized";
      acc[name] = (acc[name] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const savingsRate = totalIncome > 0 ? ((netCashFlow / totalIncome) * 100) : 0;

  if (loading) return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Reports & Analytics</h1>
      <div className="animate-pulse h-32 w-64 bg-muted rounded-lg" />
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">Financial insights based on your actual data</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period.value} onValueChange={(val) => setPeriod(PERIODS.find((p) => p.value === val) || PERIODS[0])}>
            <Select.Trigger className="w-48">
              <Select.Value placeholder={period.label} />
            </Select.Trigger>
            <Select.Content>
              {PERIODS.map((p) => (
                <Select.Item key={p.value} value={p.value}>{p.label}</Select.Item>
              ))}
            </Select.Content>
          </Select>
          {period.value === "custom" && (
            <>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </>
          )}
          <Button onClick={exportCSV}><Download className="h-4 w-4 mr-2" /> CSV</Button>
          <Button onClick={exportPDF}><FileText className="h-4 w-4 mr-2" /> PDF</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Monthly Income</CardTitle>
            <div className="text-2xl font-bold text-finance-income">{formatCurrency(totalIncome)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Monthly Expenses</CardTitle>
            <div className="text-2xl font-bold text-finance-expense">{formatCurrency(totalExpenses)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Net Cash Flow</CardTitle>
            <div className={`text-2xl font-bold ${netCashFlow >= 0 ? "text-finance-income" : "text-finance-expense"}`}>
              {formatCurrency(netCashFlow)}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Income vs Expense Trend</CardTitle>
            <CardDescription>Monthly cash flow</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyData}>
                  <Tooltip />
                  <Line dataKey="income" stroke="#10b981" name="Income" type="monotone" />
                  <Line dataKey="expense" stroke="#ef4444" name="Expense" type="monotone" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
            <CardDescription>Expense breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip />
                  <Pie
                    data={Object.entries(expenseByCategory).map(([name, value]) => ({ name, value }))}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    labelLine={false}
                  >
                    {Object.keys(expenseByCategory).map((_, i) => (
                      <Cell key={`c-${i}`} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Savings Rate</CardTitle>
            <CardDescription>Percentage of income saved</CardDescription>
          </CardHeader>
          <CardContent className="text-center py-8">
            <div className="text-4xl font-bold text-finance-savings">{savingsRate.toFixed(1)}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top Spending Categories</CardTitle>
            <CardDescription>Highest expense categories</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(expenseByCategory)
                .sort((a, b) => (b[1] as number) - (a[1] as number))
                .slice(0, 5)
                .map(([name, value]) => (
                  <div key={name} className="flex items-center justify-between p-2 text-sm">
                    <span className="text-muted-foreground">{name}</span>
                    <span className="font-medium">{formatCurrency(value as number)}</span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Export Reports</CardTitle>
            <CardDescription>Download your financial data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" onClick={exportCSV} className="w-full">
              <Download className="h-4 w-4 mr-2" /> Export CSV
            </Button>
            <Button variant="outline" onClick={exportPDF} className="w-full">
              <FileText className="h-4 w-4 mr-2" /> Export PDF
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  function exportCSV() {
    const headers = "Date,Title,Type,Category,Amount (₱),Description\n";
    const rows = transactions.map((t) =>
      `${t.date},${t.title},${t.type},${t.categories?.name || "Uncategorized"},${(t.amount / 100).toFixed(2)},${t.description || ""}`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finance-report-${period.value}.csv`;
    a.click();
  }

  function exportPDF() {
    const content = `
      <h1>Finance Report - ${period.label}</h1>
      <p>Total Income: ${formatCurrency(totalIncome)}</p>
      <p>Total Expenses: ${formatCurrency(totalExpenses)}</p>
      <p>Net Cash Flow: ${formatCurrency(netCashFlow)}</p>
      <p>Savings Rate: ${savingsRate.toFixed(1)}%</p>
      <table border="1" cellpadding="5">
        <thead><tr><th>Date</th><th>Title</th><th>Type</th><th>Category</th><th>Amount (₱)</th></tr></thead>
        <tbody>
          ${transactions.map(t => `<tr><td>${t.date}</td><td>${t.title}</td><td>${t.type}</td><td>${t.categories?.name || "Uncategorized"}</td><td>${(t.amount/100).toFixed(2)}</td></tr>`).join("")}
        </tbody>
      </table>
    `;
    const blob = new Blob([content], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finance-report-${period.value}.html`;
    a.click();
  }
}

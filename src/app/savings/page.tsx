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
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Trash2,
  Edit2,
  PiggyBank,
  TrendingUp,
  DollarSign,
  PlusCircle,
  MinusCircle,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const goalSchema = z.object({
  name: z.string().min(1, "Goal name is required"),
  target_amount: z.coerce.number().positive("Target amount must be positive"),
  current_amount: z.coerce.number().nonnegative("Current amount must be positive"),
  target_date: z.string().optional(),
  description: z.string().optional(),
});

const contributionSchema = z.object({
  amount: z.coerce.number().positive("Amount must be positive"),
  type: z.enum(["contribution", "withdrawal"]),
  date: z.string().min(1, "Date is required"),
  note: z.string().optional(),
});

export default function SavingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [goals, setGoals] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [openGoalForm, setOpenGoalForm] = React.useState(false);
  const [openContribForm, setOpenContribForm] = React.useState(false);
  const [selectedGoal, setSelectedGoal] = React.useState<any | null>(null);
  const [editingGoal, setEditingGoal] = React.useState<any | null>(null);

  React.useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function fetchData() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [gRes] = await Promise.all([
        supabase.from("savings_goals").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      setGoals(gRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function saveGoal(values: any) {
    if (!user?.id) return;
    const data = {
      user_id: user.id,
      name: values.name,
      target_amount: Math.round(values.target_amount * 100),
      current_amount: Math.round(values.current_amount * 100),
      target_date: values.target_date || null,
      description: values.description || null,
    };
    if (editingGoal) {
      await supabase.from("savings_goals").update(data).eq("id", editingGoal.id);
    } else {
      await supabase.from("savings_goals").insert(data);
    }
    setOpenGoalForm(false);
    setEditingGoal(null);
    fetchData();
  }

  async function addContribution(values: any) {
    if (!user?.id || !selectedGoal) return;
    const data = {
      goal_id: selectedGoal.id,
      amount: Math.round(values.amount * 100),
      type: values.type,
      date: values.date,
      note: values.note || null,
    };
    const { error } = await supabase.from("savings_contributions").insert(data);
    if (!error) {
      const newAmount = values.type === "contribution"
        ? selectedGoal.current_amount + Math.round(values.amount * 100)
        : selectedGoal.current_amount - Math.round(values.amount * 100);
      await supabase
        .from("savings_goals")
        .update({ current_amount: newAmount })
        .eq("id", selectedGoal.id);
      setOpenContribForm(false);
      setSelectedGoal(null);
      fetchData();
    }
  }

  async function deleteGoal(id: string) {
    await supabase.from("savings_goals").delete().eq("id", id);
    fetchData();
  }

  const completedGoals = goals.filter((g) => g.current_amount >= g.target_amount);
  const activeGoals = goals.filter((g) => g.current_amount < g.target_amount);
  const totalSaved = goals.reduce((s, g) => s + g.current_amount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.target_amount, 0);

  if (loading) return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Savings Goals</h1>
      <div className="animate-pulse h-32 w-64 bg-muted rounded-lg" />
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Savings Goals</h1>
          <p className="text-muted-foreground">Track your progress toward financial goals</p>
        </div>
        <Button onClick={() => setOpenGoalForm(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Goal
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Total Saved</CardTitle>
            <div className="text-xl font-bold text-finance-savings">
              {formatCurrency(totalSaved)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Total Target</CardTitle>
            <div className="text-xl font-bold">{formatCurrency(totalTarget)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Active Goals</CardTitle>
            <div className="text-xl font-bold">{activeGoals.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <CardTitle className="text-sm text-muted-foreground">Completed</CardTitle>
            <div className="text-xl font-bold text-finance-income">{completedGoals.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Active Goals</h2>
        </div>
        {activeGoals.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No active savings goals. Create one to get started!
          </div>
        ) : (
          activeGoals.map((goal) => {
            const percent = Math.min(100, (goal.current_amount / goal.target_amount) * 100);
            const remaining = goal.target_amount - goal.current_amount;
            return (
              <Card key={goal.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{goal.name}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant={percent >= 100 ? "savings" : "default"}>
                      {Math.round(percent)}%
                    </Badge>
                    <Button variant="ghost" size="sm" onClick={() => addContributionForGoal(goal)}>
                      <PlusCircle className="h-3 w-3" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => { setEditingGoal(goal); setOpenGoalForm(true); }}>
                      <Edit2 className="h-3 w-3" />
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => deleteGoal(goal.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="w-full bg-muted rounded-full h-2.5 mb-3">
                    <div className="h-2.5 rounded-full bg-finance-savings transition-all duration-500" style={{ width: `${percent}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="text-muted-foreground">Saved</span>
                    <span className="font-medium">{formatCurrency(goal.current_amount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="text-muted-foreground">Remaining</span>
                    <span className="font-medium">{formatCurrency(remaining)}</span>
                  </div>
                  {goal.target_date && (
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Target date</span>
                      <span>{new Date(goal.target_date).toLocaleDateString("en-PH")}</span>
                    </div>
                  )}
                  <Button variant="outline" size="sm" className="w-full mt-3" onClick={() => addContributionForGoal(goal)}>
                    Add Contribution
                  </Button>
                </CardContent>
              </Card>
            );
          })
        )}

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Completed Goals ({completedGoals.length})</h2>
        </div>
        {completedGoals.length === 0 ? null : (
          <div className="space-y-3">
            {completedGoals.map((goal) => (
              <Card key={goal.id} className="border-l-2 border-l-finance-income">
                <CardContent className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-medium">{goal.name}</CardTitle>
                    <CardDescription className="text-xs">Goal achieved!</CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-finance-income">{formatCurrency(goal.current_amount)}</div>
                    <Badge variant="savings">Completed</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <GoalForm
        open={openGoalForm}
        onClose={() => setOpenGoalForm(false)}
        onSuccess={fetchData}
        initialData={editingGoal}
        onSubmit={saveGoal}
      />

      {selectedGoal && (
        <ContributionForm
          open={openContribForm}
          onClose={() => setOpenContribForm(false)}
          goal={selectedGoal}
          onSuccess={addContribution}
        />
      )}
    </div>
  );

  function addContributionForGoal(goal: any) {
    setSelectedGoal(goal);
    setOpenContribForm(true);
  }
}

interface GoalFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData: any | null;
  onSubmit: (values: any) => void;
}

function GoalForm({
  open,
  onClose,
  onSuccess,
  initialData,
  onSubmit,
}: GoalFormProps) {
  const form = useForm<z.infer<typeof goalSchema>>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: initialData?.name || "",
      target_amount: initialData ? initialData.target_amount / 100 : 0,
      current_amount: initialData ? initialData.current_amount / 100 : 0,
      target_date: initialData?.target_date || "",
      description: initialData?.description || "",
    },
  });

  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (data: any) => {
    setSaving(true);
    try {
      await onSubmit(data);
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
          <CardTitle>
            {initialData ? "Edit Goal" : "Create Savings Goal"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Goal Name</Label>
              <Input
                id="name"
                placeholder="e.g. Emergency Fund, New Phone"
                {...form.register("name")}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="target_amount">Target Amount (₱)</Label>
                <Input
                  id="target_amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...form.register("target_amount")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="current_amount">Current Saved (₱)</Label>
                <Input
                  id="current_amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...form.register("current_amount")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="target_date">Target Date (optional)</Label>
              <Input id="target_date" type="date" {...form.register("target_date")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input id="description" placeholder="Why are you saving?" {...form.register("description")} />
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="goal-form" disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update Goal" : "Create Goal"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

interface ContributionFormProps {
  open: boolean;
  onClose: () => void;
  goal: any;
  onSuccess: (values: any) => void;
}

function ContributionForm({
  open,
  onClose,
  goal,
  onSuccess,
}: ContributionFormProps) {
  const form = useForm<z.infer<typeof contributionSchema>>({
    resolver: zodResolver(contributionSchema),
    defaultValues: { amount: 0, type: "contribution", date: new Date().toISOString().split("T")[0], note: "" },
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
      <Card className="w-[420px] mx-4">
        <CardHeader>
          <CardTitle>Add Contribution</CardTitle>
          <CardDescription>{goal.name}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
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
              <Label htmlFor="type">Type</Label>
              <select
                id="type"
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-1 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                {...form.register("type")}
              >
                <option value="contribution">Contribution</option>
                <option value="withdrawal">Withdrawal</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...form.register("date")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Note (optional)</Label>
              <Input id="note" placeholder="e.g. Monthly deposit" {...form.register("note")} />
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="contrib-form" disabled={saving}>
            {saving ? "Saving..." : "Add"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}



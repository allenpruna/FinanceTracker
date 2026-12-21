export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  user_id: string;
  title: string;
  amount: number; // stored in cents/peso subunits as integer
  type: TransactionType;
  category_id: string;
  category: Category;
  account_id: string;
  account: Account;
  date: string;
  payment_method: string;
  description?: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string | null; // null for system default categories
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: "cash" | "bank" | "ewallet" | "savings";
  balance: number; // stored in cents
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  category: Category;
  amount: number; // monthly budget in cents
  month: string; // YYYY-MM
  created_at: string;
  updated_at: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number; // in cents
  current_amount: number; // in cents
  target_date?: string | null;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SavingsContribution {
  id: string;
  goal_id: string;
  amount: number; // in cents
  type: "contribution" | "withdrawal";
  date: string;
  note?: string | null;
  created_at: string;
}

export interface RecurringTransaction {
  id: string;
  user_id: string;
  title: string;
  amount: number; // in cents
  type: TransactionType;
  category_id: string;
  category: Category;
  account_id: string;
  account: Account;
  frequency: "daily" | "weekly" | "biweekly" | "monthly" | "yearly";
  start_date: string;
  end_date?: string | null;
  next_date: string;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transfer {
  id: string;
  user_id: string;
  from_account_id: string;
  to_account_id: string;
  amount: number; // in cents
  date: string;
  description?: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "success" | "error";
  is_read: boolean;
  created_at: string;
}

export interface DashboardStats {
  totalBalance: number;
  totalIncome: number;
  totalExpenses: number;
  remainingBudget: number;
  savings: number;
}

export interface CurrencyFormatOptions {
  currency?: string;
  showSymbol?: boolean;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface TransactionFilters {
  category_id?: string;
  type?: TransactionType;
  date_from?: string;
  date_to?: string;
  search?: string;
  sort_by?: "newest" | "oldest" | "highest_amount" | "lowest_amount";
  sort_order?: "asc" | "desc";
}

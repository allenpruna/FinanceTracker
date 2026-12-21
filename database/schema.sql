-- Personal Finance & Expense Tracker - Database Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
-- PROFILES (extends Supabase Auth users)
-- ============================================
create table profiles (
  id uuid references auth.users on delete cascade not null primary key,
  full_name text,
  avatar_url text,
  preferred_currency text default 'PHP',
  date_format text default 'MM/DD/YYYY',
  theme text default 'system', -- 'light' | 'dark' | 'system'
  default_dashboard_period text default 'this_month', -- 'today' | 'this_week' | 'this_month' | 'this_year' | 'custom'
  email_notifications boolean default true,
  push_notifications boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- CATEGORIES
-- ============================================
create table categories (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade, -- null for system defaults
  name text not null,
  type text check (type in ('income', 'expense')) not null,
  color text default '#3b82f6',
  icon text default 'tag',
  is_default boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- ACCOUNTS
-- ============================================
create table accounts (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  type text check (type in ('cash', 'bank', 'ewallet', 'savings')) not null,
  balance bigint default 0, -- stored in cents (integer, avoids float errors)
  currency text default 'PHP',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- TRANSACTIONS
-- ============================================
create table transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  amount bigint not null, -- stored in cents
  type text check (type in ('income', 'expense')) not null,
  category_id uuid references categories(id) on delete set null,
  account_id uuid references accounts(id) on delete set null,
  payment_method text default 'cash',
  date date not null,
  description text,
  tags text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index transactions_user_id_idx on transactions(user_id);
create index transactions_date_idx on transactions(date);
create index transactions_type_idx on transactions(type);
create index transactions_category_id_idx on transactions(category_id);
create index transactions_account_id_idx on transactions(account_id);
create index transactions_created_at_idx on transactions(created_at);

-- ============================================
-- TRANSFERS (between accounts, not income/expense)
-- ============================================
create table transfers (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  from_account_id uuid references accounts(id) on delete set null,
  to_account_id uuid references accounts(id) on delete set null,
  amount bigint not null, -- in cents
  date date not null,
  description text,
  created_at timestamptz default now()
);

create index transfers_user_id_idx on transfers(user_id);
create index transfers_date_idx on transfers(date);

-- ============================================
-- BUDGETS
-- ============================================
create table budgets (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  category_id uuid references categories(id) on delete cascade not null,
  amount bigint not null, -- monthly budget in cents
  month text not null, -- YYYY-MM
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, category_id, month)
);

create index budgets_user_id_idx on budgets(user_id);
create index budgets_month_idx on budgets(month);

-- ============================================
-- SAVINGS GOALS
-- ============================================
create table savings_goals (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  target_amount bigint not null, -- in cents
  current_amount bigint default 0, -- in cents
  target_date date,
  description text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index savings_goals_user_id_idx on savings_goals(user_id);

-- ============================================
-- SAVINGS CONTRIBUTIONS
-- ============================================
create table savings_contributions (
  id uuid default uuid_generate_v4() primary key,
  goal_id uuid references savings_goals(id) on delete cascade not null,
  amount bigint not null, -- in cents
  type text check (type in ('contribution', 'withdrawal')) not null,
  date date not null,
  note text,
  created_at timestamptz default now()
);

create index savings_contributions_goal_id_idx on savings_contributions(goal_id);

-- ============================================
-- RECURRING TRANSACTIONS
-- ============================================
create table recurring_transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  amount bigint not null, -- in cents
  type text check (type in ('income', 'expense')) not null,
  category_id uuid references categories(id) on delete set null,
  account_id uuid references accounts(id) on delete set null,
  frequency text check (frequency in ('daily', 'weekly', 'biweekly', 'monthly', 'yearly')) not null,
  start_date date not null,
  end_date date,
  next_date date not null,
  is_enabled boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index recurring_transactions_user_id_idx on recurring_transactions(user_id);
create index recurring_transactions_next_date_idx on recurring_transactions(next_date);

-- ============================================
-- NOTIFICATIONS
-- ============================================
create table notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  message text not null,
  type text check (type in ('info', 'warning', 'success', 'error')) default 'info',
  is_read boolean default false,
  created_at timestamptz default now()
);

create index notifications_user_id_idx on notifications(user_id);
create index notifications_is_read_idx on notifications(is_read);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
alter table profiles enable row level security;
alter table categories enable row level security;
alter table accounts enable row level security;
alter table transactions enable row level security;
alter table transfers enable row level security;
alter table budgets enable row level security;
alter table savings_goals enable row level security;
alter table savings_contributions enable row level security;
alter table recurring_transactions enable row level security;
alter table notifications enable row level security;

-- Profiles: users can read/update their own profile
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

-- Categories: users can manage their own + view system defaults
create policy "Users can view categories" on categories for select using (user_id = auth.uid() or is_default = true);
create policy "Users can insert categories" on categories for insert with check (user_id = auth.uid());
create policy "Users can update own categories" on categories for update using (user_id = auth.uid());
create policy "Users can delete own categories" on categories for delete using (user_id = auth.uid() and is_default = false);

-- Accounts: users manage their own
create policy "Users can manage own accounts" on accounts for all using (user_id = auth.uid());

-- Transactions: users manage their own
create policy "Users can manage own transactions" on transactions for all using (user_id = auth.uid());

-- Transfers: users manage their own
create policy "Users can manage own transfers" on transfers for all using (user_id = auth.uid());

-- Budgets: users manage their own
create policy "Users can manage own budgets" on budgets for all using (user_id = auth.uid());

-- Savings goals: users manage their own
create policy "Users can manage own savings goals" on savings_goals for all using (user_id = auth.uid());

-- Savings contributions: users manage their own
create policy "Users can manage own savings contributions" on savings_contributions for all using (
  exists (select 1 from savings_goals where id = goal_id and user_id = auth.uid())
);

-- Recurring transactions: users manage their own
create policy "Users can manage own recurring transactions" on recurring_transactions for all using (user_id = auth.uid());

-- Notifications: users manage their own
create policy "Users can manage own notifications" on notifications for all using (user_id = auth.uid());

-- ============================================
-- SEED DEFAULT CATEGORIES
-- ============================================
insert into categories (name, type, color, icon, is_default, user_id) values
-- Income categories
('Salary', 'income', '#10b981', 'briefcase', true, null),
('Business', 'income', '#10b981', 'building-2', true, null),
('Freelance', 'income', '#10b981', 'laptop', true, null),
('Investments', 'income', '#10b981', 'trending-up', true, null),
('Allowance', 'income', '#10b981', 'hand-coins', true, null),
('Gifts', 'income', '#10b981', 'gift', true, null),
('Other Income', 'income', '#10b981', 'plus-circle', true, null),
-- Expense categories
('Food', 'expense', '#ef4444', 'utensils-crossed', true, null),
('Transportation', 'expense', '#ef4444', 'bus', true, null),
('Shopping', 'expense', '#ef4444', 'shopping-bag', true, null),
('Bills and Utilities', 'expense', '#ef4444', 'file-text', true, null),
('Entertainment', 'expense', '#ef4444', 'game-2', true, null),
('Education', 'expense', '#ef4444', 'book-open', true, null),
('Healthcare', 'expense', '#ef4444', 'heart', true, null),
('Housing', 'expense', '#ef4444', 'home', true, null),
('Subscriptions', 'expense', '#ef4444', 'refresh-cw', true, null),
('Personal Care', 'expense', '#ef4444', 'scissors', true, null),
('Other Expenses', 'expense', '#ef4444', 'minus-circle', true, null);

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Update updated_at timestamp on categories
create or replace function update_categories_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_categories_updated_at
before update on categories
for each row
execute function update_categories_updated_at();

-- Update updated_at on accounts
create or replace function update_accounts_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_accounts_updated_at
before update on accounts
for each row
execute function update_accounts_updated_at();

-- Update updated_at on transactions
create or replace function update_transactions_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_transactions_updated_at
before update on transactions
for each row
execute function update_transactions_updated_at();

-- Update updated_at on budgets
create or replace function update_budgets_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_budgets_updated_at
before update on budgets
for each row
execute function update_budgets_updated_at();

-- Update updated_at on savings_goals
create or replace function update_savings_goals_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_savings_goals_updated_at
before update on savings_goals
for each row
execute function update_savings_goals_updated_at();

-- Update updated_at on recurring_transactions
create or replace function update_recurring_transactions_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_recurring_transactions_updated_at
before update on recurring_transactions
for each row
execute function update_recurring_transactions_updated_at();

-- ============================================
-- AUTO-CREATE PROFILE ON USER SIGNUP
-- ============================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();

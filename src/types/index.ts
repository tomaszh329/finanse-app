export interface User {
    id: string;
    email: string;
    name: string;
    currency: string;
    created_at?: string;
}

export interface Category {
    id: string;
    user_id: string;
    name: string;
    icon: string;
    color: string;
    type: 'expense' | 'income';
    budget_limit: number;
    is_default: number;
}

export interface Transaction {
    id: string;
    user_id: string;
    category_id: string | null;
    amount: number;
    currency: string;
    description: string;
    merchant: string;
    type: 'expense' | 'income';
    date: string;
    payment_method: string;
    is_recurring: number;
    receipt_url: string;
    note: string;
    category_name?: string;
    category_icon?: string;
    category_color?: string;
}

export interface Budget {
    id: string;
    user_id: string;
    category_id: string | null;
    name: string;
    amount: number;
    spent: number;
    period: 'weekly' | 'monthly' | 'yearly';
    start_date: string;
    end_date: string;
    category_name?: string;
    category_icon?: string;
    category_color?: string;
    percentage?: number;
    remaining?: number;
}

export interface Subscription {
    id: string;
    user_id: string;
    name: string;
    amount: number;
    currency: string;
    billing_cycle: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
    next_payment_date: string;
    category: string;
    logo_url: string;
    notes: string;
    active: number;
}

export interface SavingsGoal {
    id: string;
    user_id: string;
    name: string;
    target_amount: number;
    current_amount: number;
    currency: string;
    deadline: string | null;
    icon: string;
    color: string;
    auto_save_amount: number;
    auto_save_frequency: 'weekly' | 'monthly';
    completed: number;
}

export interface AnalyticsOverview {
    currentMonth: { expenses: number; income: number; balance: number };
    lastMonth: { expenses: number; income: number; balance: number };
    changes: { expenses: string; income: string };
    categoryBreakdown: { id: string; name: string; icon: string; color: string; total: number; count: number }[];
    monthlyTrend: { month: string; expenses: number; income: number }[];
    subscriptionsMonthly: number;
    topMerchants: { merchant: string; total: number; count: number }[];
    forecast: { projectedExpenses: number; remaining: number; daysLeft: number };
}
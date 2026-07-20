export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string; // YYYY-MM-DD
  note?: string;
  isPinned?: boolean;
  isRecurring?: boolean;
  recurringPeriod?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  color: string; // HSL color string for flexible styling (e.g., "var(--color-category)")
  iconName: string; // Name of icon from Icons.tsx
  isFavorite?: boolean;
}

export interface Budget {
  category: string;
  limit: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string; // YYYY-MM-DD
}

export type ActiveView = 'dashboard' | 'transactions' | 'statistics' | 'budget' | 'calendar';
export type Theme = 'light' | 'dark';

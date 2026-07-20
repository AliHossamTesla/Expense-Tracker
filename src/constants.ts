import type { Category, Transaction, SavingsGoal, Budget } from './types';

export const DEFAULT_INCOME_CATEGORIES: Category[] = [
  { id: 'inc-salary', name: 'Salary', type: 'income', color: '142, 70%, 45%', iconName: 'salary', isFavorite: true },
  { id: 'inc-freelance', name: 'Freelance', type: 'income', color: '217, 91%, 60%', iconName: 'freelance' },
  { id: 'inc-investment', name: 'Investment', type: 'income', color: '262, 83%, 58%', iconName: 'investment', isFavorite: true },
  { id: 'inc-gift', name: 'Gift', type: 'income', color: '329, 86%, 56%', iconName: 'gift' },
  { id: 'inc-other', name: 'Other', type: 'income', color: '200, 15%, 55%', iconName: 'other' }
];

export const DEFAULT_EXPENSE_CATEGORIES: Category[] = [
  { id: 'exp-food', name: 'Food', type: 'expense', color: '24, 95%, 53%', iconName: 'food', isFavorite: true },
  { id: 'exp-transport', name: 'Transportation', type: 'expense', color: '199, 89%, 48%', iconName: 'transport' },
  { id: 'exp-shopping', name: 'Shopping', type: 'expense', color: '329, 86%, 56%', iconName: 'shopping' },
  { id: 'exp-bills', name: 'Bills', type: 'expense', color: '0, 84%, 60%', iconName: 'bills', isFavorite: true },
  { id: 'exp-entertainment', name: 'Entertainment', type: 'expense', color: '262, 83%, 58%', iconName: 'entertainment' },
  { id: 'exp-health', name: 'Health', type: 'expense', color: '162, 76%, 41%', iconName: 'health' },
  { id: 'exp-education', name: 'Education', type: 'expense', color: '47, 95%, 43%', iconName: 'education' },
  { id: 'exp-other', name: 'Other', type: 'expense', color: '200, 15%, 55%', iconName: 'other' }
];

// Generate consistent mock data going back 12 months
const generateMockData = (): Transaction[] => {
  const transactions: Transaction[] = [];
  const now = new Date();
  
  // Salary is deposited on the 1st of every month
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const dateStr = d.toISOString().split('T')[0];
    transactions.push({
      id: `mock-salary-${i}`,
      title: 'Monthly Salary',
      amount: 5200,
      type: 'income',
      category: 'Salary',
      date: dateStr,
      note: 'Primary corporate paycheck',
      isPinned: i === 0 // Pin the latest salary
    });

    // Freelance design gig every other month
    if (i % 2 === 0) {
      const fd = new Date(now.getFullYear(), now.getMonth() - i, 12);
      transactions.push({
        id: `mock-free-${i}`,
        title: 'Logo Design Project',
        amount: 850,
        type: 'income',
        category: 'Freelance',
        date: fd.toISOString().split('T')[0],
        note: 'Completed branding overhaul for client'
      });
    }

    // Investment dividends quarterly
    if (i % 3 === 0) {
      const idd = new Date(now.getFullYear(), now.getMonth() - i, 20);
      transactions.push({
        id: `mock-inv-${i}`,
        title: 'ETF Dividend Yield',
        amount: 230,
        type: 'income',
        category: 'Investment',
        date: idd.toISOString().split('T')[0],
        note: 'Quarterly automatic reinvestment'
      });
    }

    // Regular Monthly Expenses
    const rentDate = new Date(now.getFullYear(), now.getMonth() - i, 3);
    transactions.push({
      id: `mock-rent-${i}`,
      title: 'Apartment Rent & Utility bills',
      amount: 1450,
      type: 'expense',
      category: 'Bills',
      date: rentDate.toISOString().split('T')[0],
      note: 'Automatic wire transfer'
    });

    const netDate = new Date(now.getFullYear(), now.getMonth() - i, 5);
    transactions.push({
      id: `mock-net-${i}`,
      title: 'Fiber Internet & Mobile Plan',
      amount: 85,
      type: 'expense',
      category: 'Bills',
      date: netDate.toISOString().split('T')[0]
    });

    // Food expenses multiple times a month
    const foodDays = [5, 10, 15, 20, 25];
    foodDays.forEach((day, j) => {
      const foodDate = new Date(now.getFullYear(), now.getMonth() - i, day + (j % 3));
      transactions.push({
        id: `mock-food-${i}-${j}`,
        title: j % 2 === 0 ? 'Whole Foods Groceries' : 'Dinner with friends',
        amount: j % 2 === 0 ? 120 + (j * 15) : 45 + (j * 10),
        type: 'expense',
        category: 'Food',
        date: foodDate.toISOString().split('T')[0]
      });
    });

    // Shopping & entertainment
    if (i % 2 === 0) {
      const shopDate = new Date(now.getFullYear(), now.getMonth() - i, 18);
      transactions.push({
        id: `mock-shop-${i}`,
        title: 'Nordic Knits & Boots',
        amount: 180,
        type: 'expense',
        category: 'Shopping',
        date: shopDate.toISOString().split('T')[0]
      });
    }

    const entDate = new Date(now.getFullYear(), now.getMonth() - i, 22);
    transactions.push({
      id: `mock-ent-${i}`,
      title: i % 3 === 0 ? 'Concert Ticket' : 'Movie & Popcorn Night',
      amount: i % 3 === 0 ? 110 : 32,
      type: 'expense',
      category: 'Entertainment',
      date: entDate.toISOString().split('T')[0]
    });

    // Transportation
    const transitDate1 = new Date(now.getFullYear(), now.getMonth() - i, 8);
    const transitDate2 = new Date(now.getFullYear(), now.getMonth() - i, 24);
    transactions.push(
      {
        id: `mock-transit-${i}-1`,
        title: 'Gas Refill',
        amount: 60,
        type: 'expense',
        category: 'Transportation',
        date: transitDate1.toISOString().split('T')[0]
      },
      {
        id: `mock-transit-${i}-2`,
        title: 'Train Pass / Uber Ride',
        amount: 35,
        type: 'expense',
        category: 'Transportation',
        date: transitDate2.toISOString().split('T')[0]
      }
    );

    // Health / Fitness
    const healthDate = new Date(now.getFullYear(), now.getMonth() - i, 28);
    transactions.push({
      id: `mock-health-${i}`,
      title: 'Gym Membership & Supplements',
      amount: 75,
      type: 'expense',
      category: 'Health',
      date: healthDate.toISOString().split('T')[0]
    });
  }

  // Add some very recent transactions specifically for today and yesterday to make the feed lively
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  transactions.push(
    {
      id: 'recent-1',
      title: 'Specialty Coffee Roasters',
      amount: 6.75,
      type: 'expense',
      category: 'Food',
      date: today,
      note: 'Single origin espresso'
    },
    {
      id: 'recent-2',
      title: 'Substack Subscription',
      amount: 12.00,
      type: 'expense',
      category: 'Bills',
      date: today,
      note: 'Tech newsletter monthly billing'
    },
    {
      id: 'recent-3',
      title: 'Freelance UI Audit',
      amount: 450.00,
      type: 'income',
      category: 'Freelance',
      date: yesterday,
      note: 'Design system heuristics assessment'
    }
  );

  return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const MOCK_TRANSACTIONS = generateMockData();

export const DEFAULT_BUDGETS: Budget[] = [
  { category: 'Food', limit: 800 },
  { category: 'Bills', limit: 1600 },
  { category: 'Shopping', limit: 400 },
  { category: 'Transportation', limit: 250 },
  { category: 'Entertainment', limit: 300 }
];

export const DEFAULT_SAVINGS_GOALS: SavingsGoal[] = [
  { id: 'goal-1', name: 'Japan Travel Fund', targetAmount: 4000, currentAmount: 2850, deadline: '2026-12-15' },
  { id: 'goal-2', name: 'Emergency Nest Egg', targetAmount: 10000, currentAmount: 8500 }
];

import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Transaction, Category, Budget, SavingsGoal, ActiveView, Theme } from '../types';
import { DEFAULT_INCOME_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES, MOCK_TRANSACTIONS, DEFAULT_BUDGETS, DEFAULT_SAVINGS_GOALS } from '../constants';
import { checkAndGenerateRecurring } from '../utils/recurring';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface AppContextType {
  transactions: Transaction[];
  incomeCategories: Category[];
  expenseCategories: Category[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  activeView: ActiveView;
  theme: Theme;
  toasts: ToastMessage[];
  setActiveView: (view: ActiveView) => void;
  toggleTheme: () => void;
  showToast: (message: string, type: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  
  // Transaction actions
  addTransaction: (t: Omit<Transaction, 'id'>) => void;
  updateTransaction: (t: Transaction) => void;
  deleteTransaction: (id: string) => void;
  togglePin: (id: string) => void;
  
  // Category actions
  toggleFavoriteCategory: (id: string, isIncome: boolean) => void;
  addCategory: (name: string, type: 'income' | 'expense', color: string) => void;
  
  // Budget actions
  setCategoryBudget: (category: string, limit: number) => void;
  
  // Goal actions
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (goal: SavingsGoal) => void;
  deleteSavingsGoal: (id: string) => void;
  
  // CSV
  importTransactions: (newList: Omit<Transaction, 'id'>[]) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme State
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('expense_tracker_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    // Check system preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Active View State
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');

  // Toasts State
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Core Data States
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('expense_tracker_transactions');
    return saved ? JSON.parse(saved) : MOCK_TRANSACTIONS;
  });

  const [incomeCategories, setIncomeCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('expense_tracker_inc_categories');
    return saved ? JSON.parse(saved) : DEFAULT_INCOME_CATEGORIES;
  });

  const [expenseCategories, setExpenseCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('expense_tracker_exp_categories');
    return saved ? JSON.parse(saved) : DEFAULT_EXPENSE_CATEGORIES;
  });

  const [budgets, setBudgets] = useState<Budget[]>(() => {
    const saved = localStorage.getItem('expense_tracker_budgets');
    return saved ? JSON.parse(saved) : DEFAULT_BUDGETS;
  });

  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(() => {
    const saved = localStorage.getItem('expense_tracker_goals');
    return saved ? JSON.parse(saved) : DEFAULT_SAVINGS_GOALS;
  });

  // Apply Theme class to document element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('expense_tracker_theme', theme);
  }, [theme]);

  // Persist Data States to LocalStorage
  useEffect(() => {
    localStorage.setItem('expense_tracker_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('expense_tracker_inc_categories', JSON.stringify(incomeCategories));
  }, [incomeCategories]);

  useEffect(() => {
    localStorage.setItem('expense_tracker_exp_categories', JSON.stringify(expenseCategories));
  }, [expenseCategories]);

  useEffect(() => {
    localStorage.setItem('expense_tracker_budgets', JSON.stringify(budgets));
  }, [budgets]);

  useEffect(() => {
    localStorage.setItem('expense_tracker_goals', JSON.stringify(savingsGoals));
  }, [savingsGoals]);

  // Run recurring transaction generator once at load
  useEffect(() => {
    const timer = setTimeout(() => {
      setTransactions(prev => {
        const { newTransactions, triggeredNames } = checkAndGenerateRecurring(prev);
        if (newTransactions.length > 0) {
          triggeredNames.forEach(name => {
            showToast(`Recurring transaction "${name}" generated automatically`, 'info');
          });
          const merged = [...newTransactions, ...prev];
          return merged.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        }
        return prev;
      });
    }, 1000); // Small delay to let page load first
    return () => clearTimeout(timer);
  }, []);

  // Toast helpers
  const showToast = (message: string, type: ToastMessage['type']) => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    
    // Auto remove after 4.5 seconds
    setTimeout(() => {
      dismissToast(id);
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Helper to check budget warning when adding or editing expenses
  const checkBudgetWarning = (category: string, newAmount: number, currentTxId?: string) => {
    const budget = budgets.find(b => b.category.toLowerCase() === category.toLowerCase());
    if (!budget) return;

    // Get current month details
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-11

    // Sum matching expenses in current month
    const totalSpent = transactions
      .filter(t => {
        if (t.id === currentTxId) return false; // exclude self if editing
        if (t.type !== 'expense' || t.category.toLowerCase() !== category.toLowerCase()) return false;
        const txDate = new Date(t.date);
        return txDate.getFullYear() === currentYear && txDate.getMonth() === currentMonth;
      })
      .reduce((sum, t) => sum + t.amount, 0);

    const projectedTotal = totalSpent + newAmount;

    if (projectedTotal > budget.limit) {
      showToast(`Budget Exceeded: "${category}" spent $${projectedTotal.toFixed(2)} / limit $${budget.limit}`, 'warning');
    } else if (projectedTotal >= budget.limit * 0.9) {
      showToast(`Budget Warning: "${category}" at 90% capacity ($${projectedTotal.toFixed(2)} / $${budget.limit})`, 'warning');
    }
  };

  // Transaction CRUD
  const addTransaction = (t: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = {
      ...t,
      id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`
    };
    
    // Run budget warning
    if (newTx.type === 'expense') {
      checkBudgetWarning(newTx.category, newTx.amount);
    }

    setTransactions(prev => {
      const updated = [newTx, ...prev];
      return updated.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });
    
    showToast(`Transaction "${newTx.title}" added successfully`, 'success');
  };

  const updateTransaction = (updatedTx: Transaction) => {
    if (updatedTx.type === 'expense') {
      checkBudgetWarning(updatedTx.category, updatedTx.amount, updatedTx.id);
    }

    setTransactions(prev => {
      const updated = prev.map(t => t.id === updatedTx.id ? updatedTx : t);
      return updated.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });

    showToast(`Transaction "${updatedTx.title}" updated`, 'success');
  };

  const deleteTransaction = (id: string) => {
    const tx = transactions.find(t => t.id === id);
    if (!tx) return;

    setTransactions(prev => prev.filter(t => t.id !== id));
    showToast(`Transaction "${tx.title}" deleted`, 'info');
  };

  const togglePin = (id: string) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === id) {
        const nextState = !t.isPinned;
        showToast(nextState ? `Pinned "${t.title}" to top` : `Unpinned "${t.title}"`, 'info');
        return { ...t, isPinned: nextState };
      }
      return t;
    }));
  };

  // Categories ACTIONS
  const toggleFavoriteCategory = (id: string, isIncome: boolean) => {
    if (isIncome) {
      setIncomeCategories(prev => prev.map(c => c.id === id ? { ...c, isFavorite: !c.isFavorite } : c));
    } else {
      setExpenseCategories(prev => prev.map(c => c.id === id ? { ...c, isFavorite: !c.isFavorite } : c));
    }
    showToast('Category preference updated', 'success');
  };

  const addCategory = (name: string, type: 'income' | 'expense', color: string) => {
    const id = `custom-${type}-${Date.now()}`;
    const newCat: Category = {
      id,
      name,
      type,
      color,
      iconName: 'other',
      isFavorite: false
    };

    if (type === 'income') {
      setIncomeCategories(prev => [...prev, newCat]);
    } else {
      setExpenseCategories(prev => [...prev, newCat]);
    }
    showToast(`Category "${name}" created`, 'success');
  };

  // Budget Actions
  const setCategoryBudget = (category: string, limit: number) => {
    setBudgets(prev => {
      const existing = prev.find(b => b.category.toLowerCase() === category.toLowerCase());
      if (existing) {
        return prev.map(b => b.category.toLowerCase() === category.toLowerCase() ? { ...b, limit } : b);
      } else {
        return [...prev, { category, limit }];
      }
    });
    showToast(`Budget for "${category}" set to $${limit}`, 'success');
  };

  // Savings Goals Actions
  const addSavingsGoal = (goal: Omit<SavingsGoal, 'id'>) => {
    const newGoal: SavingsGoal = {
      ...goal,
      id: `goal-${Date.now()}`
    };
    setSavingsGoals(prev => [...prev, newGoal]);
    showToast(`Savings goal "${newGoal.name}" created`, 'success');
  };

  const updateSavingsGoal = (updatedGoal: SavingsGoal) => {
    setSavingsGoals(prev => prev.map(g => g.id === updatedGoal.id ? updatedGoal : g));
    showToast(`Savings goal "${updatedGoal.name}" updated`, 'success');
  };

  const deleteSavingsGoal = (id: string) => {
    const goal = savingsGoals.find(g => g.id === id);
    if (!goal) return;
    setSavingsGoals(prev => prev.filter(g => g.id !== id));
    showToast(`Savings goal "${goal.name}" deleted`, 'info');
  };

  // CSV Import
  const importTransactions = (newList: Omit<Transaction, 'id'>[]) => {
    if (newList.length === 0) {
      showToast('No valid transactions found in CSV file', 'error');
      return;
    }

    const createdList: Transaction[] = newList.map((t, idx) => ({
      ...t,
      id: `csv-import-${Date.now()}-${idx}`
    }));

    setTransactions(prev => {
      const merged = [...createdList, ...prev];
      return merged.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });

    showToast(`Successfully imported ${createdList.length} transactions from CSV`, 'success');
  };

  return (
    <AppContext.Provider value={{
      transactions,
      incomeCategories,
      expenseCategories,
      budgets,
      savingsGoals,
      activeView,
      theme,
      toasts,
      setActiveView,
      toggleTheme,
      showToast,
      dismissToast,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      togglePin,
      toggleFavoriteCategory,
      addCategory,
      setCategoryBudget,
      addSavingsGoal,
      updateSavingsGoal,
      deleteSavingsGoal,
      importTransactions
    }}>
      {children}
    </AppContext.Provider>
  );
};

// eslint-disable-next-line react/only-export-components
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

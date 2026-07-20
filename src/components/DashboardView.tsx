import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import type { Transaction } from '../types';
import { ArrowUpIcon, ArrowDownIcon, PlusIcon, PinIcon, PinFilledIcon, EditIcon, TrashIcon } from './Icons';

interface DashboardViewProps {
  onOpenAddModal: () => void;
  onOpenEditModal: (tx: Transaction) => void;
  onOpenDeleteConfirm: (tx: Transaction) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenAddModal,
  onOpenEditModal,
  onOpenDeleteConfirm
}) => {
  const { transactions, incomeCategories, expenseCategories, addTransaction, togglePin } = useAppContext();

  // Quick Add Local State
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickType, setQuickType] = useState<'income' | 'expense'>('expense');
  const [quickCategory, setQuickCategory] = useState('');

  // Calculations
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const currentBalance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

  // Split transactions into pinned and normal, and grab the latest 6 overall
  const pinnedTx = transactions.filter(t => t.isPinned);
  const unpinnedTx = transactions.filter(t => !t.isPinned);
  
  // Show pinned first, then fill up to 8 items total
  const recentTransactions = [...pinnedTx, ...unpinnedTx].slice(0, 8);

  // Dynamic Category options based on Type
  const currentCategories = quickType === 'income' ? incomeCategories : expenseCategories;

  // Handle Quick Add Submit
  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle || !quickAmount || !quickCategory) return;
    
    const parsedAmount = parseFloat(quickAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    addTransaction({
      title: quickTitle.trim(),
      amount: parsedAmount,
      type: quickType,
      category: quickCategory,
      date: new Date().toISOString().split('T')[0]
    });

    // Reset fields
    setQuickTitle('');
    setQuickAmount('');
  };

  // Sparkline generator (SVG paths representing recent history)
  const getSparklineData = (type: 'income' | 'expense') => {
    const last6Months = Array.from({ length: 6 }).map((_, idx) => {
      const d = new Date();
      d.setMonth(d.getMonth() - idx);
      return { year: d.getFullYear(), month: d.getMonth(), amount: 0 };
    }).reverse();

    last6Months.forEach(m => {
      transactions
        .filter(t => t.type === type)
        .forEach(t => {
          const tDate = new Date(t.date);
          if (tDate.getFullYear() === m.year && tDate.getMonth() === m.month) {
            m.amount += t.amount;
          }
        });
    });

    const maxAmount = Math.max(...last6Months.map(m => m.amount), 1);
    
    // Convert to SVG points in a 120x30 viewport
    const points = last6Months.map((m, idx) => {
      const x = (idx / 5) * 100 + 10;
      const y = 30 - (m.amount / maxAmount) * 20 - 5;
      return `${x},${y}`;
    }).join(' ');

    return points;
  };

  // Format currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2
    }).format(val);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* KPI Cards Grid */}
      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="card-title">
            <span>Current Balance</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="trend-neutral"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
          </div>
          <div className="kpi-value">{formatCurrency(currentBalance)}</div>
          <div className="kpi-trend trend-neutral">
            <span>Net equity in system</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="card-title">
            <span>Total Income</span>
            <ArrowUpIcon size={16} className="trend-up" />
          </div>
          <div className="kpi-value amount-income">{formatCurrency(totalIncome)}</div>
          <div className="kpi-trend trend-up">
            <svg width="120" height="30" className="chart-svg" style={{ overflow: 'visible' }}>
              <polyline fill="none" stroke="var(--color-success)" strokeWidth="2" strokeLinecap="round" points={getSparklineData('income')} />
            </svg>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="card-title">
            <span>Total Expenses</span>
            <ArrowDownIcon size={16} className="trend-down" />
          </div>
          <div className="kpi-value">{formatCurrency(totalExpense)}</div>
          <div className="kpi-trend trend-down">
            <svg width="120" height="30" className="chart-svg" style={{ overflow: 'visible' }}>
              <polyline fill="none" stroke="var(--color-danger)" strokeWidth="2" strokeLinecap="round" points={getSparklineData('expense')} />
            </svg>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="card-title">
            <span>Net Savings</span>
            <span className="kbd-badge">Rate: {savingsRate > 0 ? `${savingsRate.toFixed(0)}%` : '0%'}</span>
          </div>
          <div className="kpi-value" style={{ color: currentBalance >= 0 ? 'var(--color-primary)' : 'var(--color-danger)' }}>
            {formatCurrency(currentBalance)}
          </div>
          <div className="kpi-trend">
            <span className={currentBalance >= 0 ? 'trend-up' : 'trend-down'}>
              {currentBalance >= 0 ? 'Surplus wealth generated' : 'Capital deficit incurred'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Dashboard Layout Splits */}
      <div className="dashboard-layout">
        {/* Left Side: Recent Activity */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card-title" style={{ marginBottom: '8px' }}>
            <span>Recent Transactions</span>
            <button className="btn btn-secondary btn-icon-only" onClick={onOpenAddModal} title="Add Transaction">
              <PlusIcon size={16} />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="empty-state">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="empty-state-icon"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
              <h4 className="empty-state-title">No transactions logged yet</h4>
              <p className="empty-state-desc">Get started by creating a new entry manually or importing a CSV file.</p>
              <button className="btn btn-primary" onClick={onOpenAddModal}>Add Transaction</button>
            </div>
          ) : (
            <div className="table-container">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>Title & Date</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map(t => {
                    // Match category colors dynamically
                    const allCats = [...incomeCategories, ...expenseCategories];
                    const catObj = allCats.find(c => c.name.toLowerCase() === t.category.toLowerCase());
                    const catColor = catObj ? catObj.color : '200, 15%, 55%';
                    
                    return (
                      <tr key={t.id} style={{ opacity: t.isPinned ? 1 : 0.9 }}>
                        <td>
                          <div className="tr-title-cell">
                            <div 
                              className="tr-icon-wrapper" 
                              style={{ 
                                backgroundColor: t.type === 'income' ? 'var(--color-success-light)' : 'var(--color-danger-light)',
                                color: t.type === 'income' ? 'var(--color-success)' : 'var(--color-danger)'
                              }}
                            >
                              {t.type === 'income' ? '+' : '-'}
                            </div>
                            <div>
                              <div className="tr-title-text" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                {t.title}
                                {t.isPinned && (
                                  <span style={{ color: 'var(--color-warning)', display: 'inline-flex' }}>
                                    <PinFilledIcon size={12} />
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{t.date}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span 
                            className="badge category-badge" 
                            style={{ '--cat-color': catColor } as React.CSSProperties}
                          >
                            {t.category}
                          </span>
                        </td>
                        <td>
                          <span className={`tr-amount ${t.type === 'income' ? 'amount-income' : 'amount-expense'}`}>
                            {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                          </span>
                        </td>
                        <td>
                          <div className="actions-cell">
                            <button 
                              type="button"
                              className={`action-btn ${t.isPinned ? 'pin-active' : ''}`}
                              onClick={() => togglePin(t.id)}
                              title={t.isPinned ? "Unpin transaction" : "Pin transaction"}
                            >
                              {t.isPinned ? <PinFilledIcon size={14} /> : <PinIcon size={14} />}
                            </button>
                            <button 
                              type="button"
                              className="action-btn"
                              onClick={() => onOpenEditModal(t)}
                              title="Edit transaction"
                            >
                              <EditIcon size={14} />
                            </button>
                            <button 
                              type="button"
                              className="action-btn delete"
                              onClick={() => onOpenDeleteConfirm(t)}
                              title="Delete transaction"
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Side: Quick Action & Fast Summaries */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Quick Add Form Panel */}
          <div className="card">
            <h3 className="card-title">Quick Add</h3>
            <form onSubmit={handleQuickAdd} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              
              {/* Type Toggle Segmented Controller */}
              <div style={{ 
                display: 'flex', 
                backgroundColor: 'var(--bg-tertiary)', 
                borderRadius: 'var(--radius-md)', 
                padding: '3px'
              }}>
                <button
                  type="button"
                  style={{
                    flex: 1,
                    border: 'none',
                    padding: '8px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    backgroundColor: quickType === 'expense' ? 'var(--bg-secondary)' : 'transparent',
                    boxShadow: quickType === 'expense' ? 'var(--shadow-sm)' : 'none',
                    color: quickType === 'expense' ? 'var(--text-primary)' : 'var(--text-secondary)'
                  }}
                  onClick={() => {
                    setQuickType('expense');
                    setQuickCategory('');
                  }}
                >
                  Expense
                </button>
                <button
                  type="button"
                  style={{
                    flex: 1,
                    border: 'none',
                    padding: '8px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    backgroundColor: quickType === 'income' ? 'var(--bg-secondary)' : 'transparent',
                    boxShadow: quickType === 'income' ? 'var(--shadow-sm)' : 'none',
                    color: quickType === 'income' ? 'var(--text-primary)' : 'var(--text-secondary)'
                  }}
                  onClick={() => {
                    setQuickType('income');
                    setQuickCategory('');
                  }}
                >
                  Income
                </button>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Transaction title..."
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  maxLength={60}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  placeholder="Amount ($)..."
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <select
                  className="form-select"
                  value={quickCategory}
                  onChange={(e) => setQuickCategory(e.target.value)}
                  required
                >
                  <option value="" disabled>Select category</option>
                  {currentCategories.map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary"
                style={{ width: '100%', marginTop: '4px' }}
                disabled={!quickTitle || !quickAmount || !quickCategory}
              >
                Create Instance
              </button>
            </form>
          </div>

          {/* Quick Statistics Mini Widget */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 className="card-title">Distribution (this month)</h3>
            {totalExpense === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center', padding: '16px 0' }}>
                No monthly transactions recorded.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {expenseCategories.map(cat => {
                  const now = new Date();
                  const totalSpentOnCat = transactions
                    .filter(t => t.type === 'expense' && t.category.toLowerCase() === cat.name.toLowerCase())
                    .filter(t => {
                      const tDate = new Date(t.date);
                      return tDate.getFullYear() === now.getFullYear() && tDate.getMonth() === now.getMonth();
                    })
                    .reduce((sum, t) => sum + t.amount, 0);

                  if (totalSpentOnCat === 0) return null;
                  
                  const percentage = totalExpense > 0 ? (totalSpentOnCat / totalExpense) * 100 : 0;
                  
                  return (
                    <div key={cat.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                        <span style={{ fontWeight: 500 }}>{cat.name}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{formatCurrency(totalSpentOnCat)} ({percentage.toFixed(0)}%)</span>
                      </div>
                      <div className="progress-bar-bg">
                        <div 
                          className="progress-bar-fill" 
                          style={{ 
                            width: `${percentage}%`,
                            backgroundColor: `rgb(${cat.color})`
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

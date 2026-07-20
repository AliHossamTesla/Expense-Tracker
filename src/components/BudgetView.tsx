import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import type { SavingsGoal } from '../types';
import { PlusIcon, TrashIcon, EditIcon, StarIcon } from './Icons';
import { Modal } from './Modal';

export const BudgetView: React.FC = () => {
  const { 
    transactions, 
    expenseCategories, 
    budgets, 
    setCategoryBudget,
    savingsGoals,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal
  } = useAppContext();

  // Dialog / Form States
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  
  // Savings Goal form
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');

  // Budget form
  const [budgetCat, setBudgetCat] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');

  // Group transactions for the current calendar month
  const currentMonthExpenses = useMemo(() => {
    const now = new Date();
    return transactions.filter(t => {
      if (t.type !== 'expense') return false;
      const tDate = new Date(t.date);
      return tDate.getFullYear() === now.getFullYear() && tDate.getMonth() === now.getMonth();
    });
  }, [transactions]);

  // Aggregate expenditures per category
  const categorySpentMap = useMemo(() => {
    const spentMap = new Map<string, number>();
    currentMonthExpenses.forEach(t => {
      const cat = t.category.toLowerCase();
      spentMap.set(cat, (spentMap.get(cat) || 0) + t.amount);
    });
    return spentMap;
  }, [currentMonthExpenses]);

  // Budget progress data
  const budgetProgress = useMemo(() => {
    return budgets.map(b => {
      const spent = categorySpentMap.get(b.category.toLowerCase()) || 0;
      const percentage = b.limit > 0 ? (spent / b.limit) * 100 : 0;
      
      let statusColor = 'progress-safe';
      if (percentage >= 100) {
        statusColor = 'progress-alert';
      } else if (percentage >= 90) {
        statusColor = 'progress-warning';
      }

      return {
        category: b.category,
        limit: b.limit,
        spent,
        percentage,
        statusColor
      };
    });
  }, [budgets, categorySpentMap]);

  // Handle Savings Goal Save
  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName || !goalTarget) return;

    const target = parseFloat(goalTarget);
    const current = parseFloat(goalCurrent || '0');
    if (isNaN(target) || target <= 0) return;

    if (editingGoal) {
      updateSavingsGoal({
        ...editingGoal,
        name: goalName,
        targetAmount: target,
        currentAmount: current,
        deadline: goalDeadline || undefined
      });
    } else {
      addSavingsGoal({
        name: goalName,
        targetAmount: target,
        currentAmount: current,
        deadline: goalDeadline || undefined
      });
    }

    closeGoalModal();
  };

  const openAddGoal = () => {
    setEditingGoal(null);
    setGoalName('');
    setGoalTarget('');
    setGoalCurrent('0');
    setGoalDeadline('');
    setIsGoalModalOpen(true);
  };

  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setGoalTarget(String(goal.targetAmount));
    setGoalCurrent(String(goal.currentAmount));
    setGoalDeadline(goal.deadline || '');
    setIsGoalModalOpen(true);
  };

  const closeGoalModal = () => {
    setIsGoalModalOpen(false);
    setEditingGoal(null);
  };

  // Handle Budget Save
  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetCat || !budgetLimit) return;
    
    const limit = parseFloat(budgetLimit);
    if (isNaN(limit) || limit <= 0) return;

    setCategoryBudget(budgetCat, limit);
    closeBudgetModal();
  };

  const openBudgetSetup = () => {
    setBudgetCat('');
    setBudgetLimit('');
    setIsBudgetModalOpen(true);
  };

  const closeBudgetModal = () => {
    setIsBudgetModalOpen(false);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(val);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Upper Grid Split: Budgets & Goals */}
      <div className="stats-grid">
        
        {/* Left Side: Budgets list */}
        <div className="card">
          <div className="card-title">
            <span>Category Budgets (This Month)</span>
            <button className="btn btn-secondary btn-icon-only" onClick={openBudgetSetup} title="Set category budget">
              <PlusIcon size={16} />
            </button>
          </div>

          {budgetProgress.length === 0 ? (
            <div className="empty-state">
              <StarIcon className="empty-state-icon" />
              <h4 className="empty-state-title">No category budgets defined</h4>
              <p className="empty-state-desc">Define category budget limits to receive alerts when spending reaches critical thresholds.</p>
              <button className="btn btn-primary" onClick={openBudgetSetup}>Set Category Budget</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {budgetProgress.map(b => (
                <div key={b.category} className="budget-item">
                  <div className="budget-info">
                    <span className="budget-cat-name">{b.category}</span>
                    <span className="budget-status">
                      <span className="budget-numbers">{formatCurrency(b.spent)}</span>
                      <span style={{ color: 'var(--text-tertiary)' }}> / {formatCurrency(b.limit)}</span>
                    </span>
                  </div>
                  <div className="progress-bar-bg" style={{ height: '10px' }}>
                    <div 
                      className={`progress-bar-fill ${b.statusColor}`}
                      style={{ width: `${Math.min(b.percentage, 100)}%` }}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                    <span>{b.percentage.toFixed(0)}% utilization</span>
                    {b.percentage >= 100 && <span style={{ color: 'var(--color-danger)', fontWeight: 600 }}>Limit exceeded!</span>}
                    {b.percentage >= 90 && b.percentage < 100 && <span style={{ color: 'var(--color-warning)', fontWeight: 600 }}>At risk (90%+)</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Savings Goals list */}
        <div className="card">
          <div className="card-title">
            <span>Savings Goals</span>
            <button className="btn btn-secondary btn-icon-only" onClick={openAddGoal} title="Create savings goal">
              <PlusIcon size={16} />
            </button>
          </div>

          {savingsGoals.length === 0 ? (
            <div className="empty-state">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="empty-state-icon"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
              <h4 className="empty-state-title">No savings goals created</h4>
              <p className="empty-state-desc">Set targets for future asset purchases, investments, or travel plans.</p>
              <button className="btn btn-primary" onClick={openAddGoal}>Create Savings Goal</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {savingsGoals.map(goal => {
                const percentage = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
                
                return (
                  <div key={goal.id} className="card" style={{ padding: '16px', borderStyle: 'solid', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                    <div className="goal-card-content">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{goal.name}</span>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button className="action-btn" onClick={() => openEditGoal(goal)} title="Edit savings goal">
                            <EditIcon size={14} />
                          </button>
                          <button className="action-btn delete" onClick={() => deleteSavingsGoal(goal.id)} title="Delete savings goal">
                            <TrashIcon size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="goal-numbers-row">
                        <span className="goal-percentage">{percentage.toFixed(0)}%</span>
                        <div className="goal-amounts">
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(goal.currentAmount)}</span>
                          <span style={{ color: 'var(--text-tertiary)' }}> saved of {formatCurrency(goal.targetAmount)}</span>
                        </div>
                      </div>

                      <div className="progress-bar-bg" style={{ height: '8px' }}>
                        <div 
                          className="progress-bar-fill progress-safe"
                          style={{ width: `${Math.min(percentage, 100)}%`, backgroundColor: 'var(--color-primary)' }}
                        />
                      </div>

                      {goal.deadline && (
                        <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', textAlign: 'right' }}>
                          Target Deadline: {goal.deadline}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Goal Custom Dialog Modal */}
      <Modal
        isOpen={isGoalModalOpen}
        title={editingGoal ? "Edit Savings Goal" : "New Savings Goal"}
        onClose={closeGoalModal}
      >
        <form onSubmit={handleSaveGoal}>
          <div className="form-group">
            <label className="form-label">Goal Title</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Travel, emergency fund" 
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              required 
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Target Amount ($)</label>
              <input 
                type="number" 
                className="form-input" 
                placeholder="5000" 
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                required 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Current Saved ($)</label>
              <input 
                type="number" 
                className="form-input" 
                placeholder="1500" 
                value={goalCurrent}
                onChange={(e) => setGoalCurrent(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Target Date (Optional)</label>
            <input 
              type="date" 
              className="form-input" 
              value={goalDeadline}
              onChange={(e) => setGoalDeadline(e.target.value)}
            />
          </div>

          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <button type="button" className="btn btn-secondary" onClick={closeGoalModal}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Goal</button>
          </div>
        </form>
      </Modal>

      {/* Budget Setup Modal */}
      <Modal
        isOpen={isBudgetModalOpen}
        title="Define Category Budget"
        onClose={closeBudgetModal}
      >
        <form onSubmit={handleSaveBudget}>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={budgetCat}
              onChange={(e) => setBudgetCat(e.target.value)}
              required
            >
              <option value="" disabled>Select category...</option>
              {expenseCategories.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Monthly Limit ($)</label>
            <input 
              type="number" 
              className="form-input" 
              placeholder="e.g. 500" 
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(e.target.value)}
              required 
            />
          </div>

          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <button type="button" className="btn btn-secondary" onClick={closeBudgetModal}>Cancel</button>
            <button type="submit" className="btn btn-primary">Set Budget</button>
          </div>
        </form>
      </Modal>

    </div>
  );
};

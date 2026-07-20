import React, { useState, useEffect } from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import type { Transaction } from './types';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { StatisticsView } from './components/StatisticsView';
import { BudgetView } from './components/BudgetView';
import { CalendarView } from './components/CalendarView';
import { Modal } from './components/Modal';
import { 
  DashboardIcon, 
  TransactionsIcon, 
  StatisticsIcon, 
  BudgetIcon, 
  CalendarIcon, 
  PlusIcon, 
  SunIcon, 
  MoonIcon, 
  KeyboardIcon,
  XIcon,
  CheckIcon,
  AlertIcon,
  InfoIcon
} from './components/Icons';

function AppContent() {
  const {
    activeView,
    setActiveView,
    theme,
    toggleTheme,
    toasts,
    dismissToast,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    incomeCategories,
    expenseCategories,
    showToast
  } = useAppContext();

  // Dialog overlay triggers
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  // Form target data states
  const [activeTx, setActiveTx] = useState<Transaction | null>(null);
  
  // Form input field states
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState('');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [txNote, setTxNote] = useState('');
  const [txIsRecurring, setTxIsRecurring] = useState(false);
  const [txRecurringPeriod, setTxRecurringPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  // Triggered forms reset
  const resetForm = () => {
    setTxTitle('');
    setTxAmount('');
    setTxType('expense');
    setTxCategory('');
    setTxDate(new Date().toISOString().split('T')[0]);
    setTxNote('');
    setTxIsRecurring(false);
    setTxRecurringPeriod('monthly');
    setActiveTx(null);
  };

  // Keyboard Shortcuts Hook
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts if user is typing in forms to avoid conflicts
      const activeEl = document.activeElement;
      if (
        activeEl instanceof HTMLInputElement || 
        activeEl instanceof HTMLTextAreaElement || 
        activeEl instanceof HTMLSelectElement
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      switch (key) {
        case 'd':
          setActiveView('dashboard');
          showToast('View switched to Dashboard', 'info');
          break;
        case 'l':
          setActiveView('transactions');
          showToast('View switched to Log', 'info');
          break;
        case 's':
          setActiveView('statistics');
          showToast('View switched to Statistics', 'info');
          break;
        case 'b':
          setActiveView('budget');
          showToast('View switched to Budgets', 'info');
          break;
        case 'c':
          setActiveView('calendar');
          showToast('View switched to Calendar', 'info');
          break;
        case 't':
          e.preventDefault();
          resetForm();
          setIsAddOpen(true);
          break;
        case '?':
          e.preventDefault();
          setIsShortcutsOpen(prev => !prev);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveView, showToast]);

  // Handle transaction creation
  const handleCreateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txTitle || !txAmount || !txCategory || !txDate) return;

    const amount = parseFloat(txAmount);
    if (isNaN(amount) || amount <= 0) return;

    addTransaction({
      title: txTitle.trim(),
      amount,
      type: txType,
      category: txCategory,
      date: txDate,
      note: txNote.trim() || undefined,
      isRecurring: txIsRecurring,
      recurringPeriod: txIsRecurring ? txRecurringPeriod : undefined
    });

    setIsAddOpen(false);
    resetForm();
  };

  // Handle edit initiation
  const openEditModal = (tx: Transaction) => {
    setActiveTx(tx);
    setTxTitle(tx.title);
    setTxAmount(String(tx.amount));
    setTxType(tx.type);
    setTxCategory(tx.category);
    setTxDate(tx.date);
    setTxNote(tx.note || '');
    setTxIsRecurring(!!tx.isRecurring);
    setTxRecurringPeriod(tx.recurringPeriod || 'monthly');
    setIsEditOpen(true);
  };

  // Handle update commit
  const handleUpdateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTx || !txTitle || !txAmount || !txCategory || !txDate) return;

    const amount = parseFloat(txAmount);
    if (isNaN(amount) || amount <= 0) return;

    updateTransaction({
      ...activeTx,
      title: txTitle.trim(),
      amount,
      type: txType,
      category: txCategory,
      date: txDate,
      note: txNote.trim() || undefined,
      isRecurring: txIsRecurring,
      recurringPeriod: txIsRecurring ? txRecurringPeriod : undefined
    });

    setIsEditOpen(false);
    resetForm();
  };

  // Handle deletion flow
  const openDeleteConfirm = (tx: Transaction) => {
    setActiveTx(tx);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!activeTx) return;
    deleteTransaction(activeTx.id);
    setIsDeleteOpen(false);
    resetForm();
  };

  const currentCategories = txType === 'income' ? incomeCategories : expenseCategories;

  const viewLabels: Record<typeof activeView, string> = {
    dashboard: 'Dashboard Overview',
    transactions: 'Transaction Log',
    statistics: 'Financial Analytics',
    budget: 'Budgets & Goals',
    calendar: 'Pacing Calendar'
  };

  return (
    <div className="app-container">
      {/* Navigation Sidebar */}
      <aside className="sidebar">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Logo brand section */}
          <div className="brand-section">
            <div className="brand-logo">$</div>
            <span className="brand-name">Vibe Ledger</span>
          </div>

          {/* Navigation Links list */}
          <nav>
            <ul className="nav-links">
              <li>
                <button 
                  className={`nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveView('dashboard')}
                >
                  <DashboardIcon className="nav-item-icon" />
                  <span>Dashboard</span>
                </button>
              </li>
              <li>
                <button 
                  className={`nav-item ${activeView === 'transactions' ? 'active' : ''}`}
                  onClick={() => setActiveView('transactions')}
                >
                  <TransactionsIcon className="nav-item-icon" />
                  <span>Transactions</span>
                </button>
              </li>
              <li>
                <button 
                  className={`nav-item ${activeView === 'statistics' ? 'active' : ''}`}
                  onClick={() => setActiveView('statistics')}
                >
                  <StatisticsIcon className="nav-item-icon" />
                  <span>Statistics</span>
                </button>
              </li>
              <li>
                <button 
                  className={`nav-item ${activeView === 'budget' ? 'active' : ''}`}
                  onClick={() => setActiveView('budget')}
                >
                  <BudgetIcon className="nav-item-icon" />
                  <span>Budgets & Goals</span>
                </button>
              </li>
              <li>
                <button 
                  className={`nav-item ${activeView === 'calendar' ? 'active' : ''}`}
                  onClick={() => setActiveView('calendar')}
                >
                  <CalendarIcon className="nav-item-icon" />
                  <span>Calendar</span>
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {/* Footer info: Profile + theme toggler */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="user-profile">
            <div className="user-avatar">AG</div>
            <div className="user-info">
              <span className="user-name">Antigravity User</span>
              <span className="user-role">Premium Account</span>
            </div>
            
            <button 
              className="theme-toggle-btn" 
              onClick={toggleTheme}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            >
              {theme === 'light' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
            </button>
          </div>

          {/* Quick Shortcuts Trigger helper */}
          <button 
            type="button" 
            className="nav-item" 
            style={{ borderTop: '1px solid var(--border-color)', borderRadius: 0, paddingTop: '12px' }}
            onClick={() => setIsShortcutsOpen(true)}
          >
            <KeyboardIcon className="nav-item-icon" />
            <span>Shortcuts Help</span>
            <kbd className="kbd-badge" style={{ marginLeft: 'auto' }}>?</kbd>
          </button>
        </div>
      </aside>

      {/* Main Application Core viewport */}
      <main className="main-content">
        <header className="topbar">
          <h1 className="page-title">{viewLabels[activeView]}</h1>
          <div className="topbar-actions">
            <button className="btn btn-primary" onClick={() => { resetForm(); setIsAddOpen(true); }}>
              <PlusIcon size={16} />
              <span>Record Transaction</span>
            </button>
          </div>
        </header>

        <div className="content-body">
          {/* Active View Dispatcher */}
          {activeView === 'dashboard' && (
            <DashboardView 
              onOpenAddModal={() => { resetForm(); setIsAddOpen(true); }}
              onOpenEditModal={openEditModal}
              onOpenDeleteConfirm={openDeleteConfirm}
            />
          )}

          {activeView === 'transactions' && (
            <TransactionsView 
              onOpenAddModal={() => { resetForm(); setIsAddOpen(true); }}
              onOpenEditModal={openEditModal}
              onOpenDeleteConfirm={openDeleteConfirm}
            />
          )}

          {activeView === 'statistics' && <StatisticsView />}

          {activeView === 'budget' && <BudgetView />}

          {activeView === 'calendar' && (
            <CalendarView 
              onOpenEditModal={openEditModal}
              onOpenDeleteConfirm={openDeleteConfirm}
            />
          )}
        </div>
      </main>

      {/* 1. Global ADD Modal */}
      <Modal
        isOpen={isAddOpen}
        title="Add Transaction"
        onClose={() => setIsAddOpen(false)}
      >
        <form onSubmit={handleCreateTransaction}>
          
          {/* Transaction Type Segmented Toggle */}
          <div style={{ display: 'flex', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', padding: '3px', marginBottom: '16px' }}>
            <button
              type="button"
              style={{
                flex: 1,
                border: 'none',
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: txType === 'expense' ? 'var(--bg-secondary)' : 'transparent',
                boxShadow: txType === 'expense' ? 'var(--shadow-sm)' : 'none',
                color: txType === 'expense' ? 'var(--text-primary)' : 'var(--text-secondary)'
              }}
              onClick={() => {
                setTxType('expense');
                setTxCategory('');
              }}
            >
              Expense
            </button>
            <button
              type="button"
              style={{
                flex: 1,
                border: 'none',
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: txType === 'income' ? 'var(--bg-secondary)' : 'transparent',
                boxShadow: txType === 'income' ? 'var(--shadow-sm)' : 'none',
                color: txType === 'income' ? 'var(--text-primary)' : 'var(--text-secondary)'
              }}
              onClick={() => {
                setTxType('income');
                setTxCategory('');
              }}
            >
              Income
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Title</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Whole Foods Groceries"
              value={txTitle}
              onChange={(e) => setTxTitle(e.target.value)}
              required
              maxLength={60}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Amount ($)</label>
              <input 
                type="number" 
                step="any"
                className="form-input" 
                placeholder="45.50"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Category</label>
              <select 
                className="form-select"
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                required
              >
                <option value="" disabled>Select category...</option>
                {currentCategories.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Date</label>
            <input 
              type="date" 
              className="form-input"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Note (Optional)</label>
            <textarea 
              className="form-textarea" 
              rows={2} 
              placeholder="Add extra context or descriptions..."
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              maxLength={200}
            />
          </div>

          {/* Recurring transactions switch panel */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            backgroundColor: 'var(--bg-tertiary)',
            padding: '12px',
            borderRadius: 'var(--radius-md)',
            marginTop: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>Set as Recurring transaction?</span>
              <input 
                type="checkbox" 
                checked={txIsRecurring} 
                onChange={(e) => setTxIsRecurring(e.target.checked)}
                style={{ cursor: 'pointer', width: '16px', height: '16px' }}
              />
            </div>
            {txIsRecurring && (
              <div className="form-group" style={{ marginBottom: 0, marginTop: '8px' }}>
                <label className="form-label">Billing Cycle / Repeat Rate</label>
                <select 
                  className="form-select"
                  value={txRecurringPeriod}
                  onChange={(e) => setTxRecurringPeriod(e.target.value as any)}
                  style={{ backgroundColor: 'var(--bg-secondary)' }}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            )}
          </div>

          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Record</button>
          </div>
        </form>
      </Modal>

      {/* 2. Global EDIT Modal */}
      <Modal
        isOpen={isEditOpen}
        title="Edit Transaction"
        onClose={() => setIsEditOpen(false)}
      >
        <form onSubmit={handleUpdateTransaction}>
          {/* Transaction Type Segmented Toggle */}
          <div style={{ display: 'flex', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', padding: '3px', marginBottom: '16px' }}>
            <button
              type="button"
              style={{
                flex: 1,
                border: 'none',
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: txType === 'expense' ? 'var(--bg-secondary)' : 'transparent',
                boxShadow: txType === 'expense' ? 'var(--shadow-sm)' : 'none',
                color: txType === 'expense' ? 'var(--text-primary)' : 'var(--text-secondary)'
              }}
              onClick={() => {
                setTxType('expense');
                setTxCategory('');
              }}
            >
              Expense
            </button>
            <button
              type="button"
              style={{
                flex: 1,
                border: 'none',
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: txType === 'income' ? 'var(--bg-secondary)' : 'transparent',
                boxShadow: txType === 'income' ? 'var(--shadow-sm)' : 'none',
                color: txType === 'income' ? 'var(--text-primary)' : 'var(--text-secondary)'
              }}
              onClick={() => {
                setTxType('income');
                setTxCategory('');
              }}
            >
              Income
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Title</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Whole Foods Groceries"
              value={txTitle}
              onChange={(e) => setTxTitle(e.target.value)}
              required
              maxLength={60}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Amount ($)</label>
              <input 
                type="number" 
                step="any"
                className="form-input" 
                placeholder="45.50"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Category</label>
              <select 
                className="form-select"
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                required
              >
                <option value="" disabled>Select category...</option>
                {currentCategories.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Date</label>
            <input 
              type="date" 
              className="form-input"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Note (Optional)</label>
            <textarea 
              className="form-textarea" 
              rows={2} 
              placeholder="Add extra context or descriptions..."
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              maxLength={200}
            />
          </div>

          {/* Recurring transactions switch panel */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            backgroundColor: 'var(--bg-tertiary)',
            padding: '12px',
            borderRadius: 'var(--radius-md)',
            marginTop: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>Set as Recurring transaction?</span>
              <input 
                type="checkbox" 
                checked={txIsRecurring} 
                onChange={(e) => setTxIsRecurring(e.target.checked)}
                style={{ cursor: 'pointer', width: '16px', height: '16px' }}
              />
            </div>
            {txIsRecurring && (
              <div className="form-group" style={{ marginBottom: 0, marginTop: '8px' }}>
                <label className="form-label">Billing Cycle / Repeat Rate</label>
                <select 
                  className="form-select"
                  value={txRecurringPeriod}
                  onChange={(e) => setTxRecurringPeriod(e.target.value as any)}
                  style={{ backgroundColor: 'var(--bg-secondary)' }}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            )}
          </div>

          <div className="modal-footer" style={{ paddingBottom: 0 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Changes</button>
          </div>
        </form>
      </Modal>

      {/* 3. Global DELETE Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        title="Delete Transaction"
        onClose={() => setIsDeleteOpen(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Are you sure you want to delete transaction <strong>"{activeTx?.title}"</strong>? This operation cannot be undone.
          </p>
          <div className="modal-footer" style={{ border: 'none', padding: 0, marginTop: '12px' }}>
            <button className="btn btn-secondary" onClick={() => setIsDeleteOpen(false)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleConfirmDelete}>Confirm Delete</button>
          </div>
        </div>
      </Modal>

      {/* 4. Keyboard Shortcuts Cheat Sheet Modal */}
      <Modal
        isOpen={isShortcutsOpen}
        title="Keyboard Shortcuts Guide"
        onClose={() => setIsShortcutsOpen(false)}
      >
        <div className="shortcuts-help-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>
              Navigation Shortcuts
            </h4>
            <div className="shortcut-row">
              <span>Go to Dashboard</span>
              <kbd className="kbd-badge">D</kbd>
            </div>
            <div className="shortcut-row">
              <span>Go to Transaction Log</span>
              <kbd className="kbd-badge">L</kbd>
            </div>
            <div className="shortcut-row">
              <span>Go to Statistics</span>
              <kbd className="kbd-badge">S</kbd>
            </div>
            <div className="shortcut-row">
              <span>Go to Budgets & Goals</span>
              <kbd className="kbd-badge">B</kbd>
            </div>
            <div className="shortcut-row">
              <span>Go to Calendar View</span>
              <kbd className="kbd-badge">C</kbd>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>
              Action Shortcuts
            </h4>
            <div className="shortcut-row">
              <span>Record Transaction</span>
              <kbd className="kbd-badge">T</kbd>
            </div>
            <div className="shortcut-row">
              <span>Open Shortcuts Help</span>
              <kbd className="kbd-badge">?</kbd>
            </div>
            <div className="shortcut-row">
              <span>Close Active Modal</span>
              <kbd className="kbd-badge">Esc</kbd>
            </div>
          </div>
        </div>
      </Modal>

      {/* Stacking Toast Notification List */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <div className="toast-edge" />
            <div className="toast-icon">
              {toast.type === 'success' && <CheckIcon size={16} />}
              {toast.type === 'error' && <XIcon size={16} />}
              {toast.type === 'warning' && <AlertIcon size={16} />}
              {toast.type === 'info' && <InfoIcon size={16} />}
            </div>
            <span className="toast-msg">{toast.message}</span>
            <button className="toast-close" onClick={() => dismissToast(toast.id)}>
              <XIcon size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

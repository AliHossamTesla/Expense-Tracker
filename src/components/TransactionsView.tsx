import React, { useState, useMemo, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import type { Transaction } from '../types';
import { exportTransactionsToCSV, parseTransactionsCSV } from '../utils/csv';
import { SearchIcon, ExportIcon, ImportIcon, PinIcon, PinFilledIcon, EditIcon, TrashIcon } from './Icons';

interface TransactionsViewProps {
  onOpenAddModal: () => void;
  onOpenEditModal: (tx: Transaction) => void;
  onOpenDeleteConfirm: (tx: Transaction) => void;
}

type SortField = 'date' | 'title' | 'amount';
type SortOrder = 'asc' | 'desc';

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  onOpenAddModal,
  onOpenEditModal,
  onOpenDeleteConfirm
}) => {
  const { 
    transactions, 
    incomeCategories, 
    expenseCategories, 
    togglePin, 
    importTransactions,
    showToast
  } = useAppContext();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Sorting State
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Unified Categories list
  const categories = useMemo(() => {
    return [...incomeCategories, ...expenseCategories];
  }, [incomeCategories, expenseCategories]);

  // Handle file import
  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      try {
        const parsed = parseTransactionsCSV(text);
        if (parsed.length === 0) {
          showToast('No valid transactions found in CSV file', 'error');
        } else {
          importTransactions(parsed);
        }
      } catch (err) {
        console.error('CSV import error:', err);
        showToast('Error parsing CSV file. Please check structure.', 'error');
      }
    };
    reader.readAsText(file);
    
    // Reset file input value
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Trigger file input click
  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Sorting columns
  const requestSort = (field: SortField) => {
    let order: SortOrder = 'desc';
    if (sortField === field && sortOrder === 'desc') {
      order = 'asc';
    }
    setSortField(field);
    setSortOrder(order);
  };

  // Filtered & Sorted Transactions
  const processedTransactions = useMemo(() => {
    let result = [...transactions];

    // 1. Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(t => 
        t.title.toLowerCase().includes(q) || 
        (t.note && t.note.toLowerCase().includes(q))
      );
    }

    // 2. Type filter
    if (filterType !== 'all') {
      result = result.filter(t => t.type === filterType);
    }

    // 3. Category filter
    if (filterCategory !== 'all') {
      result = result.filter(t => t.category.toLowerCase() === filterCategory.toLowerCase());
    }

    // 4. Date range filter
    if (startDate) {
      result = result.filter(t => t.date >= startDate);
    }
    if (endDate) {
      result = result.filter(t => t.date <= endDate);
    }

    // 5. Apply Sort
    result.sort((a, b) => {
      // Pinned items always float on top
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;

      let valA: any = a[sortField];
      let valB: any = b[sortField];

      if (sortField === 'date') {
        valA = new Date(a.date).getTime();
        valB = new Date(b.date).getTime();
      } else if (sortField === 'title') {
        valA = a.title.toLowerCase();
        valB = b.title.toLowerCase();
      } else if (sortField === 'amount') {
        valA = a.amount;
        valB = b.amount;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [transactions, searchQuery, filterType, filterCategory, startDate, endDate, sortField, sortOrder]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(val);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('all');
    setFilterCategory('all');
    setStartDate('');
    setEndDate('');
    showToast('Filters cleared', 'info');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Search and Filters Bar */}
      <div className="filter-bar">
        <div className="filter-inputs-group">
          {/* Search Query */}
          <div className="filter-input-wrapper">
            <SearchIcon className="filter-search-icon" />
            <input
              type="text"
              className="form-input filter-search-input"
              placeholder="Search by title or note..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Type Select */}
          <select
            className="form-select filter-select"
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value as any);
              setFilterCategory('all');
            }}
          >
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          {/* Category Select */}
          <select
            className="form-select filter-select"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {filterType === 'income' && incomeCategories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            {filterType === 'expense' && expenseCategories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            {filterType === 'all' && categories.map(c => <option key={c.id} value={c.name}>{c.name} ({c.type})</option>)}
          </select>

          {/* Date range inputs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="date"
              className="form-input filter-date-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="Start Date"
            />
            <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>to</span>
            <input
              type="date"
              className="form-input filter-date-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              title="End Date"
            />
          </div>
        </div>

        {/* Action button grouping */}
        <div className="filter-actions">
          {(searchQuery || filterType !== 'all' || filterCategory !== 'all' || startDate || endDate) && (
            <button className="btn btn-secondary" onClick={clearFilters}>
              Reset Filters
            </button>
          )}

          <button className="btn btn-secondary btn-icon-only" onClick={() => exportTransactionsToCSV(processedTransactions)} title="Export to CSV">
            <ExportIcon size={16} />
          </button>

          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleCSVImport} 
            accept=".csv" 
            style={{ display: 'none' }} 
          />
          <button className="btn btn-secondary btn-icon-only" onClick={triggerFileInput} title="Import CSV">
            <ImportIcon size={16} />
          </button>

          <button className="btn btn-primary" onClick={onOpenAddModal}>
            Add Record
          </button>
        </div>
      </div>

      {/* Main Transactions Log Card */}
      <div className="card">
        {processedTransactions.length === 0 ? (
          <div className="empty-state">
            <SearchIcon className="empty-state-icon" />
            <h4 className="empty-state-title">No matching records found</h4>
            <p className="empty-state-desc">Try loosening your search terms or expanding your filter parameters.</p>
            <button className="btn btn-secondary" onClick={clearFilters}>Reset Filters</button>
          </div>
        ) : (
          <div className="table-container">
            <table className="transactions-table">
              <thead>
                <tr>
                  <th 
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => requestSort('title')}
                  >
                    Title {sortField === 'title' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th>Category</th>
                  <th 
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => requestSort('amount')}
                  >
                    Amount {sortField === 'amount' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th 
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => requestSort('date')}
                  >
                    Date {sortField === 'date' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th>Note</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {processedTransactions.map(t => {
                  const catObj = categories.find(c => c.name.toLowerCase() === t.category.toLowerCase());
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
                              {t.isRecurring && (
                                <span className="kbd-badge" style={{ padding: '1px 3px', fontSize: '9px' }}>
                                  Auto: {t.recurringPeriod}
                                </span>
                              )}
                            </div>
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
                      <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        {t.date}
                      </td>
                      <td style={{ fontSize: '13px', color: 'var(--text-tertiary)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {t.note || '—'}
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
    </div>
  );
};

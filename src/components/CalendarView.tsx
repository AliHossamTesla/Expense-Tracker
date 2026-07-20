import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import type { Transaction } from '../types';
import { ChevronLeftIcon, ChevronRightIcon, EditIcon, TrashIcon } from './Icons';

interface CalendarViewProps {
  onOpenEditModal: (tx: Transaction) => void;
  onOpenDeleteConfirm: (tx: Transaction) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  onOpenEditModal,
  onOpenDeleteConfirm
}) => {
  const { transactions } = useAppContext();
  
  // Calendar month tracker state
  const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth()); // 0-11
  
  // Selected date tracker for details panel
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  const monthLabel = useMemo(() => {
    return new Date(currentYear, currentMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [currentYear, currentMonth]);

  // Navigate months
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  // Generate Calendar Cell grid items (7 columns by 5 or 6 rows)
  const calendarCells = useMemo(() => {
    const cells: { date: Date; isCurrentMonth: boolean; dateStr: string }[] = [];
    
    // First day of current target month
    const firstDay = new Date(currentYear, currentMonth, 1);
    // Day of week of the first day (0 = Sunday, 6 = Saturday)
    // Shift so Monday is index 0: (day + 6) % 7
    const firstDayDayOfWeek = (firstDay.getDay() + 6) % 7;

    // Previous month filler days
    const prevMonthEnd = new Date(currentYear, currentMonth, 0);
    const prevMonthDaysCount = prevMonthEnd.getDate();

    for (let i = firstDayDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - 1, prevMonthDaysCount - i);
      cells.push({
        date: d,
        isCurrentMonth: false,
        dateStr: d.toISOString().split('T')[0]
      });
    }

    // Current month days
    const currentMonthEnd = new Date(currentYear, currentMonth + 1, 0);
    const currentMonthDaysCount = currentMonthEnd.getDate();

    for (let i = 1; i <= currentMonthDaysCount; i++) {
      const d = new Date(currentYear, currentMonth, i);
      cells.push({
        date: d,
        isCurrentMonth: true,
        dateStr: d.toISOString().split('T')[0]
      });
    }

    // Next month filler days (fill up to grid of multiple of 7, usually 35 or 42 cells)
    const totalCells = cells.length <= 35 ? 35 : 42;
    const remaining = totalCells - cells.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(currentYear, currentMonth + 1, i);
      cells.push({
        date: d,
        isCurrentMonth: false,
        dateStr: d.toISOString().split('T')[0]
      });
    }

    return cells;
  }, [currentYear, currentMonth]);

  // Group transactions for the current calendar state
  const calendarTransactionsMap = useMemo(() => {
    const txMap = new Map<string, Transaction[]>();
    
    transactions.forEach(t => {
      const existing = txMap.get(t.date) || [];
      existing.push(t);
      txMap.set(t.date, existing);
    });

    return txMap;
  }, [transactions]);

  // Transactions on the selected day
  const selectedDayTransactions = useMemo(() => {
    return calendarTransactionsMap.get(selectedDateStr) || [];
  }, [selectedDateStr, calendarTransactionsMap]);

  const selectedDayTotalIncome = selectedDayTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const selectedDayTotalExpense = selectedDayTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(val);
  };

  const getWeekDayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
      
      {/* Calendar grid wrapper */}
      <div className="calendar-wrapper">
        
        {/* Calendar Nav Header */}
        <div className="calendar-header">
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 600 }}>
            {monthLabel}
          </h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-secondary btn-icon-only" onClick={handlePrevMonth} title="Previous month">
              <ChevronLeftIcon size={16} />
            </button>
            <button className="btn btn-secondary btn-icon-only" onClick={handleNextMonth} title="Next month">
              <ChevronRightIcon size={16} />
            </button>
          </div>
        </div>

        {/* Calendar Grid rendering */}
        <div className="calendar-grid">
          {getWeekDayLabels.map(label => (
            <div key={label} className="calendar-day-label">
              {label}
            </div>
          ))}

          {calendarCells.map(cell => {
            const dayTxs = calendarTransactionsMap.get(cell.dateStr) || [];
            const isToday = cell.dateStr === new Date().toISOString().split('T')[0];
            const isSelected = cell.dateStr === selectedDateStr;

            return (
              <div 
                key={cell.dateStr}
                className={`calendar-cell ${!cell.isCurrentMonth ? 'calendar-cell-other-month' : ''} ${isToday ? 'calendar-cell-today' : ''}`}
                style={{ 
                  cursor: 'pointer',
                  borderColor: isSelected ? 'var(--color-primary)' : undefined,
                  boxShadow: isSelected ? '0 0 0 2px var(--color-primary-light)' : undefined,
                  backgroundColor: isSelected ? 'var(--bg-tertiary)' : undefined
                }}
                onClick={() => setSelectedDateStr(cell.dateStr)}
              >
                <div className="calendar-date-number">
                  {cell.date.getDate()}
                </div>

                {/* Day capsules indicators */}
                <div className="calendar-cell-content">
                  {dayTxs.slice(0, 3).map(tx => (
                    <div 
                      key={tx.id} 
                      className={`calendar-day-tr ${tx.type === 'income' ? 'calendar-day-inc' : 'calendar-day-exp'}`}
                      title={`${tx.title}: ${formatCurrency(tx.amount)}`}
                    >
                      {tx.title}
                    </div>
                  ))}
                  {dayTxs.length > 3 && (
                    <div style={{ fontSize: '9px', color: 'var(--text-tertiary)', fontWeight: 600, paddingLeft: '4px' }}>
                      +{dayTxs.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected day activity panel details */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 className="card-title" style={{ marginBottom: '4px' }}>Activity Detail</h3>
          <span style={{ fontSize: '13px', color: 'var(--text-tertiary)', fontWeight: 500 }}>
            {new Date(selectedDateStr).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>

        {selectedDayTransactions.length === 0 ? (
          <div className="empty-state" style={{ flex: 1 }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="empty-state-icon"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
            <h4 className="empty-state-title" style={{ fontSize: '14px' }}>No logs for this date</h4>
            <p className="empty-state-desc" style={{ fontSize: '11px' }}>Select another date in the calendar or create a transaction.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, overflowY: 'auto' }}>
            
            {/* Daily balance summary */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', backgroundColor: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600 }}>INCOME</div>
                <span className="amount-income" style={{ fontWeight: 700, fontSize: '14px' }}>{formatCurrency(selectedDayTotalIncome)}</span>
              </div>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600 }}>EXPENSE</div>
                <span className="amount-expense" style={{ fontWeight: 700, fontSize: '14px' }}>{formatCurrency(selectedDayTotalExpense)}</span>
              </div>
            </div>

            {/* List of daily transactions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {selectedDayTransactions.map(t => (
                <div 
                  key={t.id} 
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {t.title}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{t.category}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <span style={{ 
                      fontSize: '13px', 
                      fontWeight: 600, 
                      color: t.type === 'income' ? 'var(--color-success)' : 'var(--text-primary)' 
                    }}>
                      {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                    </span>
                    <div style={{ display: 'flex', gap: '2px' }}>
                      <button className="action-btn" onClick={() => onOpenEditModal(t)} title="Edit transaction">
                        <EditIcon size={12} />
                      </button>
                      <button className="action-btn delete" onClick={() => onOpenDeleteConfirm(t)} title="Delete transaction">
                        <TrashIcon size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}
      </div>

    </div>
  );
};

import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { ArrowUpIcon, ArrowDownIcon } from './Icons';

export const StatisticsView: React.FC = () => {
  const { transactions, expenseCategories } = useAppContext();

  // State for hover interactive metrics
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);
  const [hoveredBar, setHoveredBar] = useState<{ month: string; type: 'income' | 'expense'; amount: number } | null>(null);

  // Group transactions by month for the last 12 months
  const monthlyData = useMemo(() => {
    const data: { label: string; key: string; income: number; expense: number }[] = [];
    const now = new Date();

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      
      data.push({ label, key, income: 0, expense: 0 });
    }

    transactions.forEach(t => {
      const tDate = new Date(t.date);
      const key = `${tDate.getFullYear()}-${String(tDate.getMonth() + 1).padStart(2, '0')}`;
      
      const monthObj = data.find(m => m.key === key);
      if (monthObj) {
        if (t.type === 'income') {
          monthObj.income += t.amount;
        } else {
          monthObj.expense += t.amount;
        }
      }
    });

    return data;
  }, [transactions]);

  // Expenses grouped by category (current month)
  const categoryExpenses = useMemo(() => {
    const now = new Date();
    const currentMonthExpenses = transactions.filter(t => {
      if (t.type !== 'expense') return false;
      const tDate = new Date(t.date);
      return tDate.getFullYear() === now.getFullYear() && tDate.getMonth() === now.getMonth();
    });

    const totalSpent = currentMonthExpenses.reduce((sum, t) => sum + t.amount, 0);

    const breakdown = expenseCategories.map(cat => {
      const spent = currentMonthExpenses
        .filter(t => t.category.toLowerCase() === cat.name.toLowerCase())
        .reduce((sum, t) => sum + t.amount, 0);
      
      return {
        name: cat.name,
        amount: spent,
        percentage: totalSpent > 0 ? (spent / totalSpent) * 100 : 0,
        color: cat.color
      };
    }).filter(item => item.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    return { breakdown, totalSpent };
  }, [transactions, expenseCategories]);

  // Donut SVG parameters
  const radius = 50;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius; // ~314.16

  // Cumulative percentage list for SVG segments
  const donutSegments = useMemo(() => {
    let currentOffset = 0;
    
    return categoryExpenses.breakdown.map(item => {
      const segmentCircumference = (item.percentage / 100) * circumference;
      const strokeDashoffset = circumference - segmentCircumference;
      const rotation = (currentOffset / 100) * 360 - 90; // Rotate to start at top (12 o'clock)
      
      currentOffset += item.percentage;
      
      return {
        ...item,
        strokeDasharray: `${segmentCircumference} ${circumference}`,
        strokeDashoffset,
        transform: `rotate(${rotation} 75 75)`
      };
    });
  }, [categoryExpenses, circumference]);

  // Bar Chart SVG dimensions
  const chartHeight = 180;
  const chartWidth = 650;
  const paddingX = 40;
  const paddingY = 20;

  // Maximum value for bar scaling
  const maxBarValue = useMemo(() => {
    const maxVal = Math.max(...monthlyData.map(d => Math.max(d.income, d.expense)), 1000);
    // Round to nice grid interval
    return Math.ceil(maxVal / 1000) * 1000;
  }, [monthlyData]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Upper Grid: Category Breakdown (Donut) & KPI summaries */}
      <div className="stats-grid">
        
        {/* Category breakdown Card */}
        <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '20px', alignItems: 'center' }}>
          <div>
            <h3 className="card-title" style={{ marginBottom: '8px' }}>Category Breakdown</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '16px' }}>Expenses logged for the current month</p>
            
            <div style={{ position: 'relative', width: '150px', height: '150px', margin: '0 auto' }}>
              <svg width="150" height="150" viewBox="0 0 150 150" className="chart-svg">
                {/* Background base circle */}
                <circle 
                  cx="75" 
                  cy="75" 
                  r={radius} 
                  fill="none" 
                  stroke="var(--bg-tertiary)" 
                  strokeWidth={strokeWidth} 
                />
                
                {categoryExpenses.totalSpent === 0 ? (
                  <text x="75" y="75" textAnchor="middle" dominantBaseline="middle" style={{ fontSize: '11px', fill: 'var(--text-tertiary)', fontWeight: 500 }}>
                    No expenses
                  </text>
                ) : (
                  donutSegments.map(segment => {
                    const isHovered = hoveredSlice === segment.name;
                    return (
                      <circle
                        key={segment.name}
                        cx="75"
                        cy="75"
                        r={radius}
                        fill="none"
                        stroke={`rgb(${segment.color})`}
                        strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                        strokeDasharray={segment.strokeDasharray}
                        strokeDashoffset={segment.strokeDashoffset}
                        transform={segment.transform}
                        className="chart-pie-slice"
                        onMouseEnter={() => setHoveredSlice(segment.name)}
                        onMouseLeave={() => setHoveredSlice(null)}
                      />
                    );
                  })
                )}
              </svg>
              
              {/* Dynamic Center Metrics Text */}
              {categoryExpenses.totalSpent > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center',
                  pointerEvents: 'none',
                  display: 'flex',
                  flexDirection: 'column'
                }}>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.5px' }}>
                    {hoveredSlice ? hoveredSlice : 'Total Spent'}
                  </span>
                  <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
                    {hoveredSlice 
                      ? formatCurrency(categoryExpenses.breakdown.find(b => b.name === hoveredSlice)?.amount || 0)
                      : formatCurrency(categoryExpenses.totalSpent)
                    }
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Slices Legend Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto', paddingRight: '8px' }}>
            {categoryExpenses.breakdown.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                No expenses logged this month.
              </div>
            ) : (
              categoryExpenses.breakdown.map(item => (
                <div 
                  key={item.name} 
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: hoveredSlice === item.name ? 'var(--bg-tertiary)' : 'transparent',
                    cursor: 'pointer',
                    transition: 'background-color var(--transition-fast)'
                  }}
                  onMouseEnter={() => setHoveredSlice(item.name)}
                  onMouseLeave={() => setHoveredSlice(null)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: `rgb(${item.color})` }} />
                    <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>{item.name}</span>
                  </div>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontFamily: 'var(--font-heading)', fontWeight: 600 }}>
                    {formatCurrency(item.amount)} ({item.percentage.toFixed(0)}%)
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* High-level metrics summaries */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyItems: 'center', gap: '16px' }}>
          <h3 className="card-title">12 Months Summary</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', flex: 1, alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-success)', fontWeight: 600, fontSize: '14px' }}>
                <ArrowUpIcon size={16} />
                <span>Gross Income</span>
              </div>
              <div style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--text-primary)' }}>
                {formatCurrency(monthlyData.reduce((sum, m) => sum + m.income, 0))}
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>12-month accumulated income</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-danger)', fontWeight: 600, fontSize: '14px' }}>
                <ArrowDownIcon size={16} />
                <span>Gross Expense</span>
              </div>
              <div style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--text-primary)' }}>
                {formatCurrency(monthlyData.reduce((sum, m) => sum + m.expense, 0))}
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>12-month accumulated expense</span>
            </div>
          </div>
        </div>
      </div>

      {/* 12-Month Bar Chart Overview */}
      <div className="card stats-span-all">
        <h3 className="card-title">Income vs Expenses Overview</h3>
        <div style={{ position: 'relative', overflowX: 'auto', padding: '10px 0' }}>
          <svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="chart-svg">
            
            {/* Draw Y-axis gridlines & scales */}
            {Array.from({ length: 4 }).map((_, idx) => {
              const val = (maxBarValue / 3) * idx;
              const y = chartHeight - paddingY - ((val / maxBarValue) * (chartHeight - 2 * paddingY));
              return (
                <g key={idx}>
                  <line 
                    x1={paddingX} 
                    y1={y} 
                    x2={chartWidth - paddingX} 
                    y2={y} 
                    className="chart-grid-line"
                  />
                  <text 
                    x={paddingX - 10} 
                    y={y + 4} 
                    textAnchor="end" 
                    className="chart-axis-text"
                  >
                    {formatCurrency(val)}
                  </text>
                </g>
              );
            })}

            {/* Draw Month Columns */}
            {monthlyData.map((dataPoint, idx) => {
              const colWidth = (chartWidth - 2 * paddingX) / 12;
              const xStart = paddingX + idx * colWidth;
              
              // Column scales
              const incHeight = (dataPoint.income / maxBarValue) * (chartHeight - 2 * paddingY);
              const expHeight = (dataPoint.expense / maxBarValue) * (chartHeight - 2 * paddingY);
              
              // Rect coordinates (Y is top edge, so we subtract from bottom coordinate)
              const incY = chartHeight - paddingY - incHeight;
              const expY = chartHeight - paddingY - expHeight;

              const barWidth = (colWidth - 10) / 2;

              return (
                <g key={dataPoint.key}>
                  {/* Income Bar (Emerald) */}
                  {dataPoint.income > 0 && (
                    <rect
                      x={xStart + 3}
                      y={incY}
                      width={barWidth}
                      height={incHeight}
                      fill="var(--color-success)"
                      opacity="0.85"
                      rx="3"
                      className="chart-bar"
                      onMouseEnter={() => setHoveredBar({ month: dataPoint.label, type: 'income', amount: dataPoint.income })}
                      onMouseLeave={() => setHoveredBar(null)}
                    />
                  )}

                  {/* Expense Bar (Rose) */}
                  {dataPoint.expense > 0 && (
                    <rect
                      x={xStart + barWidth + 5}
                      y={expY}
                      width={barWidth}
                      height={expHeight}
                      fill="var(--color-danger)"
                      opacity="0.85"
                      rx="3"
                      className="chart-bar"
                      onMouseEnter={() => setHoveredBar({ month: dataPoint.label, type: 'expense', amount: dataPoint.expense })}
                      onMouseLeave={() => setHoveredBar(null)}
                    />
                  )}

                  {/* X-axis Label text */}
                  <text
                    x={xStart + colWidth / 2}
                    y={chartHeight - 4}
                    textAnchor="middle"
                    className="chart-axis-text"
                    style={{ fontSize: '10px' }}
                  >
                    {dataPoint.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Interactive Hover Tooltip details */}
          {hoveredBar && (
            <div style={{
              position: 'absolute',
              top: '10px',
              right: '20px',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 12px',
              boxShadow: 'var(--shadow-md)',
              fontSize: '12px',
              display: 'flex',
              flexDirection: 'column',
              zIndex: 10
            }}>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{hoveredBar.month}</span>
              <span style={{ 
                color: hoveredBar.type === 'income' ? 'var(--color-success)' : 'var(--color-danger)',
                fontWeight: 700 
              }}>
                {hoveredBar.type === 'income' ? 'Income: ' : 'Expenses: '}
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(hoveredBar.amount)}
              </span>
            </div>
          )}
        </div>
      </div>
      
    </div>
  );
};

import type { Transaction } from '../types';

/**
 * Escapes a cell value for CSV output following RFC 4180 rules.
 */
const escapeCSVCell = (val: string | number | undefined): string => {
  if (val === undefined || val === null) return '""';
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Exports transaction list to CSV string and triggers download.
 */
export const exportTransactionsToCSV = (transactions: Transaction[]): void => {
  const headers = ['Title', 'Amount', 'Type', 'Category', 'Date', 'Note', 'Pinned', 'Recurring', 'Period'];
  const rows = transactions.map(t => [
    t.title,
    t.amount,
    t.type,
    t.category,
    t.date,
    t.note || '',
    t.isPinned ? 'true' : 'false',
    t.isRecurring ? 'true' : 'false',
    t.recurringPeriod || ''
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(escapeCSVCell).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `transactions_export_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Parses and validates CSV text into a list of partial Transactions.
 * Guarantees schema validation to avoid database corruption or injection.
 */
export const parseTransactionsCSV = (csvText: string): Omit<Transaction, 'id'>[] => {
  const lines = csvText.split(/\r?\n/);
  if (lines.length <= 1) return [];

  const parsedTransactions: Omit<Transaction, 'id'>[] = [];
  
  // Basic parsing supporting simple double quotes (avoiding full parsing library size)
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Simple RFC 4180 CSV line parser
    const cells: string[] = [];
    let cell = '';
    let insideQuote = false;

    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        insideQuote = !insideQuote;
      } else if (char === ',' && !insideQuote) {
        cells.push(cell.trim());
        cell = '';
      } else {
        cell += char;
      }
    }
    cells.push(cell.trim());

    // Clean quotes around cells
    const cleanCells = cells.map(c => {
      if (c.startsWith('"') && c.endsWith('"')) {
        return c.substring(1, c.length - 1).replace(/""/g, '"');
      }
      return c;
    });

    if (cleanCells.length < 5) continue; // Minimum required columns: Title, Amount, Type, Category, Date

    const [title, rawAmount, type, category, date, note, rawPinned, rawRecurring, recurringPeriod] = cleanCells;

    // Validate fields strictly to prevent malicious injections or NaN errors
    const cleanTitle = title.trim().substring(0, 100); // Caps title length
    if (!cleanTitle) continue;

    const amount = parseFloat(rawAmount);
    if (isNaN(amount) || amount <= 0) continue;

    const cleanType = type.toLowerCase() === 'income' ? 'income' : 'expense';
    const cleanCategory = category.trim().substring(0, 50);
    
    // Check for valid Date format (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    
    const isPinned = rawPinned?.toLowerCase() === 'true';
    const isRecurring = rawRecurring?.toLowerCase() === 'true';
    const cleanPeriod = (recurringPeriod === 'daily' || recurringPeriod === 'weekly' || recurringPeriod === 'monthly' || recurringPeriod === 'yearly') 
      ? recurringPeriod 
      : undefined;

    parsedTransactions.push({
      title: cleanTitle,
      amount,
      type: cleanType,
      category: cleanCategory,
      date,
      note: note ? note.substring(0, 200) : undefined, // Caps note length
      isPinned,
      isRecurring,
      recurringPeriod: cleanPeriod
    });
  }

  return parsedTransactions;
};

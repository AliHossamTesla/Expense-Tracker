import type { Transaction } from '../types';

/**
 * Checks for due recurring transactions and generates new transaction instances.
 * Returns a tuple containing:
 * 1. The list of newly created transactions.
 * 2. An array of names of recurring transactions that were triggered (for notification toasts).
 */
export const checkAndGenerateRecurring = (
  transactions: Transaction[]
): { newTransactions: Transaction[]; triggeredNames: string[] } => {
  const recurringTemplates = transactions.filter(t => t.isRecurring && t.recurringPeriod);
  if (recurringTemplates.length === 0) {
    return { newTransactions: [], triggeredNames: [] };
  }

  // Group recurring templates by a signature to find the latest date for each series
  const seriesLatestDate = new Map<string, { date: Date; template: Transaction }>();

  recurringTemplates.forEach(t => {
    const signature = `${t.title.trim().toLowerCase()}|${t.category}|${t.amount}|${t.recurringPeriod}`;
    const txDate = new Date(t.date);
    const existing = seriesLatestDate.get(signature);
    
    if (!existing || txDate.getTime() > existing.date.getTime()) {
      seriesLatestDate.set(signature, { date: txDate, template: t });
    }
  });

  const newTransactions: Transaction[] = [];
  const triggeredNames = new Set<string>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  seriesLatestDate.forEach(({ date: lastDate, template }) => {
    let current = new Date(lastDate);
    const period = template.recurringPeriod!;
    
    // Safety guard to prevent infinite loops if dates are invalid
    let iterations = 0;
    const maxIterations = 100;

    while (iterations < maxIterations) {
      // Advance current date by period
      if (period === 'daily') {
        current.setDate(current.getDate() + 1);
      } else if (period === 'weekly') {
        current.setDate(current.getDate() + 7);
      } else if (period === 'monthly') {
        current.setMonth(current.getMonth() + 1);
      } else if (period === 'yearly') {
        current.setFullYear(current.getFullYear() + 1);
      }

      current.setHours(0, 0, 0, 0);

      // If the advanced date is in the future, we stop generating
      if (current.getTime() > today.getTime()) {
        break;
      }

      // Generate a new transaction instance
      const dateStr = current.toISOString().split('T')[0];
      const newTx: Transaction = {
        ...template,
        id: `recurring-${template.id}-${current.getTime()}`,
        date: dateStr,
        isPinned: false // New instances are not pinned by default
      };

      newTransactions.push(newTx);
      triggeredNames.add(template.title);
      iterations++;
    }
  });

  return {
    newTransactions,
    triggeredNames: Array.from(triggeredNames)
  };
};

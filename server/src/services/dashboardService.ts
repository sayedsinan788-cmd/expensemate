import { transactionRepository } from '../repositories/transactionRepository';
import { budgetRepository } from '../repositories/budgetRepository';
import { savingsGoalRepository } from '../repositories/savingsGoalRepository';
import { query } from '../config/database';

export const dashboardService = {
  getSummary(userId: number) {
    // 1. Overall totals
    const totals = transactionRepository.getTotalsByUser(userId);

    // 2. Current Month totals
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    const startOfMonth = `${currentYear}-${currentMonth}-01`;
    const endOfMonth = `${currentYear}-${currentMonth}-31`;

    const monthTotals = transactionRepository.getTotalsByUser(userId, startOfMonth, endOfMonth);

    // 3. Recent 5 transactions
    const { transactions: recentTransactions } = transactionRepository.find(userId, {
      limit: 5,
      offset: 0,
      sortBy: 'transaction_date',
      sortOrder: 'DESC',
    });

    // 4. Budgets
    const budgets = budgetRepository.findByUser(userId).slice(0, 4);

    // 5. Savings Goals
    const savingsGoals = savingsGoalRepository.findByUser(userId).slice(0, 4);

    // 6. Top Expense Categories this month
    const categorySpendingSql = `
      SELECT 
        c.id, c.name, c.color, c.icon,
        COALESCE(SUM(t.amount), 0) as total_amount
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ? AND t.type = 'expense' AND t.transaction_date >= ? AND t.transaction_date <= ?
      GROUP BY c.id
      ORDER BY total_amount DESC
      LIMIT 5
    `;
    const topCategories = query(categorySpendingSql, [userId, startOfMonth, endOfMonth]);

    return {
      totals: {
        allTimeIncome: totals.totalIncome,
        allTimeExpense: totals.totalExpenses,
        allTimeBalance: totals.balance,
        monthIncome: monthTotals.totalIncome,
        monthExpense: monthTotals.totalExpenses,
        monthBalance: monthTotals.balance,
      },
      recentTransactions,
      budgets,
      savingsGoals,
      topCategories,
    };
  },
};

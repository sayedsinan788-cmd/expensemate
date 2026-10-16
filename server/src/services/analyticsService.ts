import { query, queryOne } from '../config/database';
import { transactionRepository } from '../repositories/transactionRepository';

export const analyticsService = {
  getSummary(userId: number, startDate?: string, endDate?: string) {
    const totals = transactionRepository.getTotalsByUser(userId, startDate, endDate);

    let where = 'WHERE user_id = ?';
    const params: any[] = [userId];
    if (startDate) {
      where += ' AND transaction_date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      where += ' AND transaction_date <= ?';
      params.push(endDate);
    }

    const countRow = queryOne<{ count: number; avgExpense: number }>(
      `SELECT 
         COUNT(*) as count,
         COALESCE(AVG(CASE WHEN type = 'expense' THEN amount END), 0) as avgExpense
       FROM transactions ${where}`,
      params
    );

    const savingsRate = totals.totalIncome > 0
      ? Math.max(0, Math.round(((totals.totalIncome - totals.totalExpenses) / totals.totalIncome) * 100))
      : 0;

    return {
      totalIncome: totals.totalIncome,
      totalExpenses: totals.totalExpenses,
      netSavings: totals.balance,
      savingsRate,
      transactionCount: countRow ? countRow.count : 0,
      averageExpense: countRow ? Math.round(countRow.avgExpense * 100) / 100 : 0,
    };
  },

  getCategoryBreakdown(userId: number, type: 'expense' | 'income' = 'expense', startDate?: string, endDate?: string) {
    let where = 'WHERE t.user_id = ? AND t.type = ?';
    const params: any[] = [userId, type];

    if (startDate) {
      where += ' AND t.transaction_date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      where += ' AND t.transaction_date <= ?';
      params.push(endDate);
    }

    const sql = `
      SELECT 
        c.id, c.name, c.color, c.icon,
        COALESCE(SUM(t.amount), 0) as total_amount,
        COUNT(t.id) as transaction_count
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      ${where}
      GROUP BY c.id
      ORDER BY total_amount DESC
    `;

    const categories = query<any>(sql, params);
    const overallTotal = categories.reduce((sum, c) => sum + (c.total_amount || 0), 0);

    return categories.map((cat) => ({
      ...cat,
      percentage: overallTotal > 0 ? Math.round((cat.total_amount / overallTotal) * 100) : 0,
    }));
  },

  getMonthlyTrends(userId: number) {
    // Generate monthly spending trends for the last 6 months
    const sql = `
      SELECT 
        SUBSTR(transaction_date, 1, 7) as month,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
      FROM transactions
      WHERE user_id = ?
      GROUP BY SUBSTR(transaction_date, 1, 7)
      ORDER BY month ASC
      LIMIT 12
    `;

    const rows = query<{ month: string; income: number; expense: number }>(sql, [userId]);
    return rows.map((r) => ({
      month: r.month,
      income: r.income,
      expense: r.expense,
      savings: r.income - r.expense,
    }));
  },
};

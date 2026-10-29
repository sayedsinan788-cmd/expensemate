import { query, queryOne } from '../config/database';
import { budgetRepository, BudgetEntity } from '../repositories/budgetRepository';
import { savingsGoalRepository, SavingsGoalEntity } from '../repositories/savingsGoalRepository';
import { detectedExpenseRepository, DetectedExpenseEntity } from '../repositories/detectedExpenseRepository';

export interface FinancialContextMetrics {
  currentMonth: string;
  monthlyIncome: number;
  monthlyExpenses: number;
  netMonthlySurplus: number;
  savingsRate: number;
  cumulativeNetSavings: number;
  totalBudgetLimit: number;
  totalBudgetSpent: number;
  totalBudgetRemaining: number;
  activeBudgetCount: number;
  totalSavingsTarget: number;
  totalSavingsAllocated: number;
  totalSavingsRemainingNeeded: number;
  activeGoalsCount: number;
  pendingDetectedCount: number;
  pendingDetectedAmount: number;
  liquidDiscretionaryBuffer: number;
  hasIncomeRecords: boolean;
  hasExpenseRecords: boolean;
  hasBudgets: boolean;
  hasGoals: boolean;
}

export interface FinancialSummaryResult {
  metrics: FinancialContextMetrics;
  text: string;
}

export const financialContextService = {
  /**
   * Retrieves strictly isolated financial records for the authenticated user
   * and calculates key budgeting, savings, cash-flow, and affordability metrics.
   *
   * @param userId Authenticated user ID (must come from req.user.id, never user input)
   * @param currency User's preferred currency symbol (e.g. '₹', '$')
   */
  getFinancialSummary(userId: number, currency: string = '₹'): FinancialSummaryResult {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const startOfMonth = `${year}-${month}-01`;
    const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
    const endOfMonth = `${year}-${month}-${String(lastDay).padStart(2, '0')}`;
    const monthName = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });

    // 1. Current Month Confirmed Transactions
    const monthRow = queryOne<{
      monthly_income: number;
      monthly_expenses: number;
      income_count: number;
      expense_count: number;
    }>(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS monthly_income,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS monthly_expenses,
         COUNT(CASE WHEN type = 'income' THEN 1 END) AS income_count,
         COUNT(CASE WHEN type = 'expense' THEN 1 END) AS expense_count
       FROM transactions
       WHERE user_id = ? AND transaction_date >= ? AND transaction_date <= ?`,
      [userId, startOfMonth, endOfMonth]
    );

    const monthlyIncome = monthRow?.monthly_income || 0;
    const monthlyExpenses = monthRow?.monthly_expenses || 0;
    const incomeCount = monthRow?.income_count || 0;
    const expenseCount = monthRow?.expense_count || 0;
    const netMonthlySurplus = monthlyIncome - monthlyExpenses;
    const savingsRate =
      monthlyIncome > 0 ? Math.round(((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100) : 0;

    // Top spending categories for the current month
    const categorySpend = query<{ name: string; total: number }>(
      `SELECT c.name, COALESCE(SUM(t.amount), 0) AS total
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ? AND t.type = 'expense' AND t.transaction_date >= ? AND t.transaction_date <= ?
       GROUP BY c.name
       ORDER BY total DESC
       LIMIT 5`,
      [userId, startOfMonth, endOfMonth]
    );

    // 2. Cumulative Tracked Cash Flow / Net Savings Reserve
    const cumulativeRow = queryOne<{
      total_income: number;
      total_expenses: number;
    }>(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses
       FROM transactions
       WHERE user_id = ?`,
      [userId]
    );

    const totalHistoricalIncome = cumulativeRow?.total_income || 0;
    const totalHistoricalExpenses = cumulativeRow?.total_expenses || 0;
    const cumulativeNetSavings = Math.max(0, totalHistoricalIncome - totalHistoricalExpenses);

    // 3. Active Budgets
    const budgets: BudgetEntity[] = budgetRepository.findByUser(userId);
    const totalBudgetLimit = budgets.reduce((acc, b) => acc + (b.amount || 0), 0);
    const totalBudgetSpent = budgets.reduce((acc, b) => acc + (b.spent || 0), 0);
    const totalBudgetRemaining = Math.max(0, totalBudgetLimit - totalBudgetSpent);

    // 4. Savings Goals
    const goals: SavingsGoalEntity[] = savingsGoalRepository.findByUser(userId);
    const totalSavingsTarget = goals.reduce((acc, g) => acc + (g.target_amount || 0), 0);
    const totalSavingsAllocated = goals.reduce((acc, g) => acc + (g.current_amount || 0), 0);
    const totalSavingsRemainingNeeded = Math.max(0, totalSavingsTarget - totalSavingsAllocated);

    // 5. Pending / Detected Expenses & Commitments
    const pendingDetected: DetectedExpenseEntity[] = detectedExpenseRepository.find(
      userId,
      'pending_review'
    );
    const pendingDetectedCount = pendingDetected.length;
    const pendingDetectedAmount = pendingDetected.reduce((acc, d) => acc + (d.amount || 0), 0);

    // 6. Liquid Discretionary Surplus Buffer
    const liquidDiscretionaryBuffer = Math.max(0, netMonthlySurplus - pendingDetectedAmount);

    const hasIncomeRecords = monthlyIncome > 0 || totalHistoricalIncome > 0;
    const hasExpenseRecords = monthlyExpenses > 0 || totalHistoricalExpenses > 0;
    const hasBudgets = budgets.length > 0;
    const hasGoals = goals.length > 0;

    const metrics: FinancialContextMetrics = {
      currentMonth: monthName,
      monthlyIncome,
      monthlyExpenses,
      netMonthlySurplus,
      savingsRate,
      cumulativeNetSavings,
      totalBudgetLimit,
      totalBudgetSpent,
      totalBudgetRemaining,
      activeBudgetCount: budgets.length,
      totalSavingsTarget,
      totalSavingsAllocated,
      totalSavingsRemainingNeeded,
      activeGoalsCount: goals.length,
      pendingDetectedCount,
      pendingDetectedAmount,
      liquidDiscretionaryBuffer,
      hasIncomeRecords,
      hasExpenseRecords,
      hasBudgets,
      hasGoals,
    };

    // Format category spend lines
    const categorySummary =
      categorySpend.length > 0
        ? categorySpend.map((c) => `${c.name}: ${currency}${c.total.toLocaleString()}`).join(', ')
        : 'None recorded this month';

    // Format budget lines
    const budgetSummary =
      budgets.length > 0
        ? budgets
            .slice(0, 5)
            .map(
              (b) =>
                `${b.category_name || 'Category'}: ${currency}${(b.spent || 0).toLocaleString()} spent / ${currency}${b.amount.toLocaleString()} limit (${b.percentage || 0}%)`
            )
            .join('; ')
        : 'No active budgets configured';

    // Format goal lines
    const goalSummary =
      goals.length > 0
        ? goals
            .slice(0, 5)
            .map(
              (g) =>
                `${g.name}: ${currency}${g.current_amount.toLocaleString()} / ${currency}${g.target_amount.toLocaleString()} (${g.percentage || 0}%)`
            )
            .join('; ')
        : 'No savings goals set';

    const text = `
=== CONFIRMED USER FINANCIAL SNAPSHOT (CURRENCY: ${currency}) ===
- Reporting Period: ${monthName}
- Monthly Confirmed Income: ${currency}${monthlyIncome.toLocaleString()} (${incomeCount} record${incomeCount === 1 ? '' : 's'})
- Monthly Confirmed Expenses: ${currency}${monthlyExpenses.toLocaleString()} (${expenseCount} record${expenseCount === 1 ? '' : 's'})
- Net Monthly Cash Flow / Surplus: ${currency}${netMonthlySurplus.toLocaleString()} ${netMonthlySurplus < 0 ? '[DEFICIT WARNING: Spending exceeds income]' : netMonthlySurplus === 0 ? '[BREAK-EVEN]' : '[POSITIVE SURPLUS]'}
- Current Savings Rate: ${savingsRate}%
- Cumulative Tracked Net Savings Reserve: ${currency}${cumulativeNetSavings.toLocaleString()}
- Active Budgets: ${budgets.length} category budgets (${currency}${totalBudgetSpent.toLocaleString()} spent of ${currency}${totalBudgetLimit.toLocaleString()} limit, ${currency}${totalBudgetRemaining.toLocaleString()} remaining headroom)
  Details: ${budgetSummary}
- Expense Categories Breakdown: ${categorySummary}
- Active Savings Goals: ${goals.length} goals (${currency}${totalSavingsAllocated.toLocaleString()} saved towards ${currency}${totalSavingsTarget.toLocaleString()} target)
  Details: ${goalSummary}
- Pending Detected Expenses / Upcoming Bills: ${pendingDetectedCount} item${pendingDetectedCount === 1 ? '' : 's'} totaling ${currency}${pendingDetectedAmount.toLocaleString()}
- Estimated Monthly Discretionary Buffer: ${currency}${liquidDiscretionaryBuffer.toLocaleString()}

DATA RECORD STATUS:
- Confirmed Income Records: ${hasIncomeRecords ? 'Available' : 'None recorded'}
- Confirmed Expense Records: ${hasExpenseRecords ? 'Available' : 'None recorded'}
- Active Budgets Configured: ${hasBudgets ? 'Yes' : 'No'}
- Savings Goals Configured: ${hasGoals ? 'Yes' : 'No'}
NOTE: These figures are pre-calculated server-side strictly from this authenticated user's records.
`.trim();

    return { metrics, text };
  },
};


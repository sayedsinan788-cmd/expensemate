import { query, queryOne, execute } from '../config/database';

export interface BudgetEntity {
  id: number;
  user_id: number;
  category_id: number;
  amount: number;
  period: 'monthly' | 'weekly';
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  spent?: number;
  remaining?: number;
  percentage?: number;
}

export const budgetRepository = {
  findByUser(userId: number): BudgetEntity[] {
    const sql = `
      SELECT 
        b.id, b.user_id, b.category_id, b.amount, b.period, b.start_date, b.end_date,
        b.created_at, b.updated_at,
        c.name as category_name, c.icon as category_icon, c.color as category_color,
        (
          SELECT COALESCE(SUM(t.amount), 0)
          FROM transactions t
          WHERE t.user_id = b.user_id
            AND t.category_id = b.category_id
            AND t.type = 'expense'
            AND t.transaction_date >= b.start_date
            AND t.transaction_date <= b.end_date
        ) as spent
      FROM budgets b
      JOIN categories c ON b.category_id = c.id
      WHERE b.user_id = ?
      ORDER BY b.id DESC
    `;

    const rows = query<any>(sql, [userId]);
    return rows.map((r) => {
      const spent = r.spent || 0;
      const remaining = Math.max(0, r.amount - spent);
      const percentage = r.amount > 0 ? Math.round((spent / r.amount) * 100) : 0;
      return {
        ...r,
        spent,
        remaining,
        percentage,
      };
    });
  },

  findByIdAndUser(id: number, userId: number): BudgetEntity | null {
    const sql = `
      SELECT 
        b.id, b.user_id, b.category_id, b.amount, b.period, b.start_date, b.end_date,
        b.created_at, b.updated_at,
        c.name as category_name, c.icon as category_icon, c.color as category_color,
        (
          SELECT COALESCE(SUM(t.amount), 0)
          FROM transactions t
          WHERE t.user_id = b.user_id
            AND t.category_id = b.category_id
            AND t.type = 'expense'
            AND t.transaction_date >= b.start_date
            AND t.transaction_date <= b.end_date
        ) as spent
      FROM budgets b
      JOIN categories c ON b.category_id = c.id
      WHERE b.id = ? AND b.user_id = ?
    `;

    const row: any = queryOne(sql, [id, userId]);
    if (!row) return null;

    const spent = row.spent || 0;
    const remaining = Math.max(0, row.amount - spent);
    const percentage = row.amount > 0 ? Math.round((spent / row.amount) * 100) : 0;

    return {
      ...row,
      spent,
      remaining,
      percentage,
    };
  },

  create(userId: number, data: {
    category_id: number;
    amount: number;
    period?: 'monthly' | 'weekly';
    start_date: string;
    end_date: string;
  }): BudgetEntity {
    const res = execute(
      `INSERT INTO budgets (user_id, category_id, amount, period, start_date, end_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.category_id,
        data.amount,
        data.period || 'monthly',
        data.start_date,
        data.end_date,
      ]
    );

    const created = this.findByIdAndUser(res.lastInsertRowId, userId);
    if (!created) throw new Error('Failed to create budget.');
    return created;
  },

  update(
    id: number,
    userId: number,
    data: {
      category_id?: number;
      amount?: number;
      period?: 'monthly' | 'weekly';
      start_date?: string;
      end_date?: string;
    }
  ): BudgetEntity | null {
    const existing = this.findByIdAndUser(id, userId);
    if (!existing) return null;

    const sets: string[] = [];
    const params: any[] = [];

    if (data.category_id !== undefined) {
      sets.push('category_id = ?');
      params.push(data.category_id);
    }
    if (data.amount !== undefined) {
      sets.push('amount = ?');
      params.push(data.amount);
    }
    if (data.period !== undefined) {
      sets.push('period = ?');
      params.push(data.period);
    }
    if (data.start_date) {
      sets.push('start_date = ?');
      params.push(data.start_date);
    }
    if (data.end_date) {
      sets.push('end_date = ?');
      params.push(data.end_date);
    }

    if (sets.length === 0) return existing;

    sets.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id, userId);

    execute(`UPDATE budgets SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`, params);
    return this.findByIdAndUser(id, userId);
  },

  delete(id: number, userId: number): boolean {
    const res = execute('DELETE FROM budgets WHERE id = ? AND user_id = ?', [id, userId]);
    return res.changes > 0;
  },
};

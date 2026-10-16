import { query, queryOne, execute } from '../config/database';

export interface SavingsGoalEntity {
  id: number;
  user_id: number;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date?: string;
  color: string;
  created_at: string;
  updated_at: string;
  percentage?: number;
  remaining?: number;
}

export const savingsGoalRepository = {
  findByUser(userId: number): SavingsGoalEntity[] {
    const rows = query<SavingsGoalEntity>(
      'SELECT * FROM savings_goals WHERE user_id = ? ORDER BY id DESC',
      [userId]
    );

    return rows.map((g) => ({
      ...g,
      remaining: Math.max(0, g.target_amount - g.current_amount),
      percentage: g.target_amount > 0 ? Math.min(100, Math.round((g.current_amount / g.target_amount) * 100)) : 0,
    }));
  },

  findByIdAndUser(id: number, userId: number): SavingsGoalEntity | null {
    const row = queryOne<SavingsGoalEntity>(
      'SELECT * FROM savings_goals WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    if (!row) return null;

    return {
      ...row,
      remaining: Math.max(0, row.target_amount - row.current_amount),
      percentage: row.target_amount > 0 ? Math.min(100, Math.round((row.current_amount / row.target_amount) * 100)) : 0,
    };
  },

  create(userId: number, data: {
    name: string;
    target_amount: number;
    current_amount?: number;
    target_date?: string;
    color?: string;
  }): SavingsGoalEntity {
    const res = execute(
      `INSERT INTO savings_goals (user_id, name, target_amount, current_amount, target_date, color)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.name.trim(),
        data.target_amount,
        data.current_amount || 0,
        data.target_date || null,
        data.color || '#10b981',
      ]
    );

    const created = this.findByIdAndUser(res.lastInsertRowId, userId);
    if (!created) throw new Error('Failed to create savings goal.');
    return created;
  },

  update(
    id: number,
    userId: number,
    data: {
      name?: string;
      target_amount?: number;
      current_amount?: number;
      target_date?: string;
      color?: string;
    }
  ): SavingsGoalEntity | null {
    const existing = this.findByIdAndUser(id, userId);
    if (!existing) return null;

    const sets: string[] = [];
    const params: any[] = [];

    if (data.name !== undefined) {
      sets.push('name = ?');
      params.push(data.name.trim());
    }
    if (data.target_amount !== undefined) {
      sets.push('target_amount = ?');
      params.push(data.target_amount);
    }
    if (data.current_amount !== undefined) {
      sets.push('current_amount = ?');
      params.push(data.current_amount);
    }
    if (data.target_date !== undefined) {
      sets.push('target_date = ?');
      params.push(data.target_date || null);
    }
    if (data.color !== undefined) {
      sets.push('color = ?');
      params.push(data.color);
    }

    if (sets.length === 0) return existing;

    sets.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id, userId);

    execute(`UPDATE savings_goals SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`, params);
    return this.findByIdAndUser(id, userId);
  },

  delete(id: number, userId: number): boolean {
    const res = execute('DELETE FROM savings_goals WHERE id = ? AND user_id = ?', [id, userId]);
    return res.changes > 0;
  },
};

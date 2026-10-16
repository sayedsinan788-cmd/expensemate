import { query, queryOne, execute } from '../config/database';

export interface TransactionEntity {
  id: number;
  user_id: number;
  type: 'income' | 'expense';
  amount: number;
  category_id: number;
  description: string;
  transaction_date: string;
  source: 'manual' | 'auto_detected';
  payment_method: string | null;
  external_dedupe_key: string | null;
  version: number;
  created_at: string;
  updated_at: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
}

export interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  type?: 'income' | 'expense';
  categoryId?: number;
  paymentMethod?: string;
  source?: 'manual' | 'auto_detected';
  search?: string;
  sortBy?: 'transaction_date' | 'amount' | 'created_at';
  sortOrder?: 'ASC' | 'DESC';
  limit?: number;
  offset?: number;
}

const SELECT_COLUMNS = `
  t.id, t.user_id, t.type, t.amount, t.category_id, t.description, t.transaction_date,
  t.source, t.payment_method, t.external_dedupe_key, t.version, t.created_at, t.updated_at,
  c.name as category_name, c.icon as category_icon, c.color as category_color
`;

export const transactionRepository = {
  find(userId: number, filters: TransactionFilters = {}): { transactions: TransactionEntity[]; total: number } {
    let where = 'WHERE t.user_id = ?';
    const params: any[] = [userId];

    if (filters.startDate) {
      where += ' AND t.transaction_date >= ?';
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      where += ' AND t.transaction_date <= ?';
      params.push(filters.endDate);
    }
    if (filters.type) {
      where += ' AND t.type = ?';
      params.push(filters.type);
    }
    if (filters.categoryId) {
      where += ' AND t.category_id = ?';
      params.push(filters.categoryId);
    }
    if (filters.paymentMethod) {
      where += ' AND t.payment_method = ?';
      params.push(filters.paymentMethod);
    }
    if (filters.source) {
      where += ' AND t.source = ?';
      params.push(filters.source);
    }
    if (filters.search && filters.search.trim()) {
      where += ' AND (t.description LIKE ? OR c.name LIKE ?)';
      const term = `%${filters.search.trim()}%`;
      params.push(term, term);
    }

    // Count query
    const countSql = `
      SELECT COUNT(*) as total
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      ${where}
    `;
    const countResult = queryOne<{ total: number }>(countSql, params);
    const total = countResult ? countResult.total : 0;

    // Sorting
    const allowedSort = ['transaction_date', 'amount', 'created_at'];
    const sortCol = allowedSort.includes(filters.sortBy || '') ? filters.sortBy : 'transaction_date';
    const sortDir = filters.sortOrder === 'ASC' ? 'ASC' : 'DESC';

    let listSql = `
      SELECT ${SELECT_COLUMNS}
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      ${where}
      ORDER BY t.${sortCol} ${sortDir}, t.id DESC
    `;

    if (filters.limit) {
      listSql += ' LIMIT ? OFFSET ?';
      params.push(filters.limit, filters.offset || 0);
    }

    const transactions = query<TransactionEntity>(listSql, params);
    return { transactions, total };
  },

  findByIdAndUser(id: number, userId: number): TransactionEntity | null {
    const sql = `
      SELECT ${SELECT_COLUMNS}
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ? AND t.user_id = ?
    `;
    return queryOne<TransactionEntity>(sql, [id, userId]);
  },

  findByDedupeKey(userId: number, dedupeKey: string): TransactionEntity | null {
    const sql = `
      SELECT ${SELECT_COLUMNS}
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ? AND t.external_dedupe_key = ?
    `;
    return queryOne<TransactionEntity>(sql, [userId, dedupeKey]);
  },

  create(userId: number, data: {
    type: 'income' | 'expense';
    amount: number;
    category_id: number;
    description?: string;
    transaction_date: string;
    source?: 'manual' | 'auto_detected';
    payment_method?: string | null;
    external_dedupe_key?: string | null;
  }): TransactionEntity {
    const res = execute(
      `INSERT INTO transactions
         (user_id, type, amount, category_id, description, transaction_date,
          source, payment_method, external_dedupe_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.type,
        data.amount,
        data.category_id,
        data.description || '',
        data.transaction_date,
        data.source || 'manual',
        data.payment_method || null,
        data.external_dedupe_key || null,
      ]
    );

    const created = this.findByIdAndUser(res.lastInsertRowId, userId);
    if (!created) throw new Error('Failed to create transaction.');
    return created;
  },

  update(
    id: number,
    userId: number,
    data: {
      type?: 'income' | 'expense';
      amount?: number;
      category_id?: number;
      description?: string;
      transaction_date?: string;
      payment_method?: string | null;
    }
  ): TransactionEntity | null {
    const existing = this.findByIdAndUser(id, userId);
    if (!existing) return null;

    const sets: string[] = [];
    const params: any[] = [];

    if (data.type) {
      sets.push('type = ?');
      params.push(data.type);
    }
    if (data.amount !== undefined) {
      sets.push('amount = ?');
      params.push(data.amount);
    }
    if (data.category_id !== undefined) {
      sets.push('category_id = ?');
      params.push(data.category_id);
    }
    if (data.description !== undefined) {
      sets.push('description = ?');
      params.push(data.description);
    }
    if (data.transaction_date) {
      sets.push('transaction_date = ?');
      params.push(data.transaction_date);
    }
    if (data.payment_method !== undefined) {
      sets.push('payment_method = ?');
      params.push(data.payment_method);
    }

    if (sets.length === 0) return existing;

    // Bump the version so concurrent/stale edits can be detected (see
    // transactionController update for the optimistic-concurrency check).
    sets.push('version = version + 1');
    sets.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id, userId);

    execute(`UPDATE transactions SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`, params);
    return this.findByIdAndUser(id, userId);
  },

  delete(id: number, userId: number): boolean {
    const res = execute('DELETE FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);
    return res.changes > 0;
  },

  getTotalsByUser(userId: number, startDate?: string, endDate?: string) {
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

    const incomeSql = `SELECT COALESCE(SUM(amount), 0) as total FROM transactions ${where} AND type = 'income'`;
    const expenseSql = `SELECT COALESCE(SUM(amount), 0) as total FROM transactions ${where} AND type = 'expense'`;

    const incomeRow = queryOne<{ total: number }>(incomeSql, params);
    const expenseRow = queryOne<{ total: number }>(expenseSql, params);

    const totalIncome = incomeRow ? incomeRow.total : 0;
    const totalExpenses = expenseRow ? expenseRow.total : 0;
    const balance = totalIncome - totalExpenses;

    return { totalIncome, totalExpenses, balance };
  },
};

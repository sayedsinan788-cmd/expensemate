import { query, queryOne, execute } from '../config/database';

export type DetectionStatus = 'pending_review' | 'confirmed' | 'dismissed';
export type DetectionConfidence = 'low' | 'medium' | 'high';

export interface DetectedExpenseEntity {
  id: number;
  user_id: number;
  amount: number | null;
  currency: string;
  merchant: string | null;
  transaction_date: string | null;
  category_id: number | null;
  suggested_category_name: string | null;
  payment_method: string | null;
  source_app: string | null;
  source_app_label: string | null;
  detection_status: DetectionStatus;
  confidence: DetectionConfidence;
  dedupe_key: string;
  content_hash: string | null;
  parser_id: string | null;
  confirmed_transaction_id: number | null;
  created_at: string;
  updated_at: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
}

export interface DetectedExpenseInput {
  amount: number | null;
  currency: string;
  merchant: string | null;
  transaction_date: string | null;
  category_id: number | null;
  suggested_category_name: string | null;
  payment_method: string | null;
  source_app: string | null;
  source_app_label: string | null;
  confidence: DetectionConfidence;
  dedupe_key: string;
  content_hash: string | null;
  parser_id: string | null;
}

const SELECT_COLUMNS = `
  d.id, d.user_id, d.amount, d.currency, d.merchant, d.transaction_date,
  d.category_id, d.suggested_category_name, d.payment_method, d.source_app,
  d.source_app_label, d.detection_status, d.confidence, d.dedupe_key,
  d.content_hash, d.parser_id, d.confirmed_transaction_id, d.created_at, d.updated_at,
  c.name AS category_name, c.icon AS category_icon, c.color AS category_color
`;

export const detectedExpenseRepository = {
  find(userId: number, status?: DetectionStatus): DetectedExpenseEntity[] {
    let sql = `
      SELECT ${SELECT_COLUMNS}
      FROM detected_expenses d
      LEFT JOIN categories c ON d.category_id = c.id
      WHERE d.user_id = ?
    `;
    const params: any[] = [userId];
    if (status) {
      sql += ' AND d.detection_status = ?';
      params.push(status);
    }
    sql += ' ORDER BY d.created_at DESC, d.id DESC';
    return query<DetectedExpenseEntity>(sql, params);
  },

  findByIdAndUser(id: number, userId: number): DetectedExpenseEntity | null {
    return queryOne<DetectedExpenseEntity>(
      `SELECT ${SELECT_COLUMNS}
       FROM detected_expenses d
       LEFT JOIN categories c ON d.category_id = c.id
       WHERE d.id = ? AND d.user_id = ?`,
      [id, userId]
    );
  },

  findByDedupeKey(userId: number, dedupeKey: string): DetectedExpenseEntity | null {
    return queryOne<DetectedExpenseEntity>(
      `SELECT ${SELECT_COLUMNS}
       FROM detected_expenses d
       LEFT JOIN categories c ON d.category_id = c.id
       WHERE d.user_id = ? AND d.dedupe_key = ?`,
      [userId, dedupeKey]
    );
  },

  findByContentHash(userId: number, contentHash: string): DetectedExpenseEntity | null {
    return queryOne<DetectedExpenseEntity>(
      `SELECT ${SELECT_COLUMNS}
       FROM detected_expenses d
       LEFT JOIN categories c ON d.category_id = c.id
       WHERE d.user_id = ? AND d.content_hash = ? LIMIT 1`,
      [userId, contentHash]
    );
  },

  /**
   * Idempotent ingest keyed on (user_id, dedupe_key). Repeated or updated
   * notifications with the same key update the existing row instead of
   * creating duplicates. Returns whether a new row was created.
   */
  upsert(userId: number, data: DetectedExpenseInput): { record: DetectedExpenseEntity; created: boolean } {
    const existing = this.findByDedupeKey(userId, data.dedupe_key);

    if (existing) {
      // Never resurrect or mutate a row the user already reviewed.
      if (existing.detection_status !== 'pending_review') {
        return { record: existing, created: false };
      }

      execute(
        `UPDATE detected_expenses SET
           amount = ?, currency = ?, merchant = ?, transaction_date = ?,
           suggested_category_name = COALESCE(?, suggested_category_name),
           payment_method = COALESCE(?, payment_method),
           confidence = ?, content_hash = ?, parser_id = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND user_id = ?`,
        [
          data.amount,
          data.currency,
          data.merchant,
          data.transaction_date,
          data.suggested_category_name,
          data.payment_method,
          data.confidence,
          data.content_hash,
          data.parser_id,
          existing.id,
          userId,
        ]
      );
      const record = this.findByIdAndUser(existing.id, userId);
      return { record: record!, created: false };
    }

    const res = execute(
      `INSERT INTO detected_expenses
         (user_id, amount, currency, merchant, transaction_date, category_id,
          suggested_category_name, payment_method, source_app, source_app_label,
          detection_status, confidence, dedupe_key, content_hash, parser_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, ?, ?, ?)`,
      [
        userId,
        data.amount,
        data.currency,
        data.merchant,
        data.transaction_date,
        data.category_id,
        data.suggested_category_name,
        data.payment_method,
        data.source_app,
        data.source_app_label,
        data.confidence,
        data.dedupe_key,
        data.content_hash,
        data.parser_id,
      ]
    );

    const record = this.findByIdAndUser(res.lastInsertRowId, userId);
    if (!record) throw new Error('Failed to create detected expense.');
    return { record, created: true };
  },

  update(
    id: number,
    userId: number,
    data: Partial<Pick<DetectedExpenseInput, 'amount' | 'merchant' | 'transaction_date' | 'category_id' | 'payment_method'>>
  ): DetectedExpenseEntity | null {
    const existing = this.findByIdAndUser(id, userId);
    if (!existing) return null;
    if (existing.detection_status !== 'pending_review') return existing;

    const sets: string[] = [];
    const params: any[] = [];

    if (data.amount !== undefined) {
      sets.push('amount = ?');
      params.push(data.amount);
    }
    if (data.merchant !== undefined) {
      sets.push('merchant = ?');
      params.push(data.merchant);
    }
    if (data.transaction_date !== undefined) {
      sets.push('transaction_date = ?');
      params.push(data.transaction_date);
    }
    if (data.category_id !== undefined) {
      sets.push('category_id = ?');
      params.push(data.category_id);
    }
    if (data.payment_method !== undefined) {
      sets.push('payment_method = ?');
      params.push(data.payment_method);
    }

    if (sets.length > 0) {
      sets.push('updated_at = CURRENT_TIMESTAMP');
      params.push(id, userId);
      execute(`UPDATE detected_expenses SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`, params);
    }
    return this.findByIdAndUser(id, userId);
  },

  setStatus(
    id: number,
    userId: number,
    status: DetectionStatus,
    confirmedTransactionId: number | null = null
  ): DetectedExpenseEntity | null {
    execute(
      `UPDATE detected_expenses
       SET detection_status = ?, confirmed_transaction_id = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`,
      [status, confirmedTransactionId, id, userId]
    );
    return this.findByIdAndUser(id, userId);
  },

  delete(id: number, userId: number): boolean {
    const res = execute('DELETE FROM detected_expenses WHERE id = ? AND user_id = ?', [id, userId]);
    return res.changes > 0;
  },

  deleteByStatus(userId: number, status: DetectionStatus): number {
    const res = execute('DELETE FROM detected_expenses WHERE user_id = ? AND detection_status = ?', [
      userId,
      status,
    ]);
    return res.changes;
  },

  countByStatus(userId: number): Record<string, number> {
    const rows = query<{ detection_status: string; count: number }>(
      'SELECT detection_status, COUNT(*) as count FROM detected_expenses WHERE user_id = ? GROUP BY detection_status',
      [userId]
    );
    const result: Record<string, number> = { pending_review: 0, confirmed: 0, dismissed: 0 };
    for (const row of rows) {
      result[row.detection_status] = row.count;
    }
    return result;
  },
};

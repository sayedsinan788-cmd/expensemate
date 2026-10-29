import { query, queryOne, execute } from '../config/database';

export type FeedbackType = 'general' | 'bug' | 'feature' | 'improvement';
export type FeedbackStatus = 'pending' | 'reviewed' | 'resolved';

export interface FeedbackEntity {
  id: number;
  user_id: number;
  user_name?: string;
  user_email?: string;
  type: FeedbackType;
  rating: number | null;
  message: string;
  status: FeedbackStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateFeedbackInput {
  type?: FeedbackType;
  rating?: number | null;
  message: string;
}

export const feedbackRepository = {
  create(userId: number, data: CreateFeedbackInput): FeedbackEntity {
    const type = data.type || 'general';
    const rating = typeof data.rating === 'number' && data.rating >= 1 && data.rating <= 5 ? data.rating : null;
    const message = (data.message || '').trim();

    const res = execute(
      `INSERT INTO feedback (user_id, type, rating, message, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [userId, type, rating, message]
    );

    const inserted = this.findById(res.lastInsertRowId);
    if (!inserted) {
      throw new Error('Failed to retrieve newly created feedback');
    }
    return inserted;
  },

  findById(id: number): FeedbackEntity | null {
    return queryOne<FeedbackEntity>(
      `SELECT f.*, u.name as user_name, u.email as user_email
       FROM feedback f
       LEFT JOIN users u ON f.user_id = u.id
       WHERE f.id = ?`,
      [id]
    );
  },

  findByUser(userId: number): FeedbackEntity[] {
    return query<FeedbackEntity>(
      `SELECT f.*, u.name as user_name, u.email as user_email
       FROM feedback f
       LEFT JOIN users u ON f.user_id = u.id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
      [userId]
    );
  },

  findAll(filters: { status?: string; type?: string; search?: string } = {}): FeedbackEntity[] {
    let sql = `
      SELECT f.*, u.name as user_name, u.email as user_email
      FROM feedback f
      LEFT JOIN users u ON f.user_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filters.status && filters.status !== 'all') {
      sql += ' AND f.status = ?';
      params.push(filters.status);
    }

    if (filters.type && filters.type !== 'all') {
      sql += ' AND f.type = ?';
      params.push(filters.type);
    }

    if (filters.search && filters.search.trim()) {
      sql += ' AND (f.message LIKE ? OR u.name LIKE ? OR u.email LIKE ?)';
      const term = `%${filters.search.trim()}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY f.created_at DESC';

    return query<FeedbackEntity>(sql, params);
  },

  updateStatus(id: number, status: FeedbackStatus, adminNotes?: string): FeedbackEntity | null {
    const existing = this.findById(id);
    if (!existing) return null;

    const notes = adminNotes !== undefined ? adminNotes : existing.admin_notes;

    execute(
      `UPDATE feedback
       SET status = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [status, notes, id]
    );

    return this.findById(id);
  },

  delete(id: number): boolean {
    const res = execute('DELETE FROM feedback WHERE id = ?', [id]);
    return res.changes > 0;
  },
};


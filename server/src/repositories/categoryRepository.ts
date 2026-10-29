import { query, queryOne, execute } from '../config/database';

export interface CategoryEntity {
  id: number;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
  is_default: number;
  user_id: number | null;
  created_at: string;
  updated_at: string;
}

export const categoryRepository = {
  findAccessible(userId: number, type?: 'income' | 'expense'): CategoryEntity[] {
    let sql = 'SELECT * FROM categories WHERE (is_default = 1 OR user_id = ?)';
    const params: any[] = [userId];

    if (type) {
      sql += ' AND type = ?';
      params.push(type);
    }
    sql += ' ORDER BY name ASC';

    return query<CategoryEntity>(sql, params);
  },

  findById(id: number): CategoryEntity | null {
    return queryOne<CategoryEntity>('SELECT * FROM categories WHERE id = ?', [id]);
  },

  create(category: {
    name: string;
    type: 'income' | 'expense';
    icon?: string;
    color?: string;
    is_default?: number;
    user_id?: number | null;
  }): CategoryEntity {
    const res = execute(
      'INSERT INTO categories (name, type, icon, color, is_default, user_id) VALUES (?, ?, ?, ?, ?, ?)',
      [
        category.name.trim(),
        category.type,
        category.icon || 'Tag',
        category.color || '#64748b',
        category.is_default || 0,
        category.user_id || null,
      ]
    );
    const created = this.findById(res.lastInsertRowId);
    if (!created) throw new Error('Failed to create category.');
    return created;
  },

  update(
    id: number,
    userId: number,
    isAdmin: boolean,
    updates: { name?: string; icon?: string; color?: string }
  ): CategoryEntity | null {
    const existing = this.findById(id);
    if (!existing) return null;

    // Check permissions: only admin can edit default categories; user can only edit their own
    if (existing.is_default && !isAdmin) {
      throw new Error('Default system categories can only be modified by administrators.');
    }
    if (!existing.is_default && existing.user_id !== userId && !isAdmin) {
      throw new Error('You do not have permission to modify this category.');
    }

    const sets: string[] = [];
    const params: any[] = [];

    if (updates.name) {
      sets.push('name = ?');
      params.push(updates.name.trim());
    }
    if (updates.icon) {
      sets.push('icon = ?');
      params.push(updates.icon);
    }
    if (updates.color) {
      sets.push('color = ?');
      params.push(updates.color);
    }

    if (sets.length === 0) return existing;

    sets.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    execute(`UPDATE categories SET ${sets.join(', ')} WHERE id = ?`, params);
    return this.findById(id);
  },

  delete(id: number, userId: number, isAdmin: boolean): boolean {
    const existing = this.findById(id);
    if (!existing) return false;

    if (existing.is_default && !isAdmin) {
      throw new Error('Default system categories cannot be deleted by users.');
    }
    if (!existing.is_default && existing.user_id !== userId && !isAdmin) {
      throw new Error('You do not have permission to delete this category.');
    }

    // Check if category is in use
    const inUse = queryOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM transactions WHERE category_id = ?',
      [id]
    );
    if (inUse && inUse.count > 0) {
      throw new Error('Cannot delete category because it is assigned to existing transactions.');
    }

    const res = execute('DELETE FROM categories WHERE id = ?', [id]);
    return res.changes > 0;
  },

  findAllAdmin(): CategoryEntity[] {
    // Administrators only need the shared system categories. User-created
    // categories stay private and are never exposed through the admin portal.
    return query<CategoryEntity>(
      'SELECT * FROM categories WHERE is_default = 1 ORDER BY type ASC, name ASC'
    );
  },
};

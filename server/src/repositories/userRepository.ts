import { query, queryOne, execute } from '../config/database';

export interface UserEntity {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'user' | 'admin';
  currency: string;
  created_at: string;
  updated_at: string;
}

export const userRepository = {
  findByEmail(email: string): UserEntity | null {
    return queryOne<UserEntity>('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
  },

  findById(id: number): UserEntity | null {
    return queryOne<UserEntity>('SELECT * FROM users WHERE id = ?', [id]);
  },

  create(user: { name: string; email: string; password_hash: string; role?: string; currency?: string }): UserEntity {
    const res = execute(
      'INSERT INTO users (name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?)',
      [user.name.trim(), user.email.toLowerCase().trim(), user.password_hash, user.role || 'user', user.currency || '₹']
    );
    const created = this.findById(res.lastInsertRowId);
    if (!created) {
      throw new Error('Failed to create user record.');
    }
    return created;
  },

  update(id: number, fields: { name?: string; currency?: string; password_hash?: string }): UserEntity | null {
    const updates: string[] = [];
    const params: any[] = [];

    if (fields.name !== undefined) {
      updates.push('name = ?');
      params.push(fields.name.trim());
    }
    if (fields.currency !== undefined) {
      updates.push('currency = ?');
      params.push(fields.currency);
    }
    if (fields.password_hash !== undefined) {
      updates.push('password_hash = ?');
      params.push(fields.password_hash);
    }

    if (updates.length === 0) return this.findById(id);

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);

    execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    return this.findById(id);
  },

  findAll(): Omit<UserEntity, 'password_hash'>[] {
    return query<Omit<UserEntity, 'password_hash'>>(
      'SELECT id, name, email, role, currency, created_at, updated_at FROM users ORDER BY id ASC'
    );
  },

  delete(id: number): boolean {
    const res = execute('DELETE FROM users WHERE id = ?', [id]);
    return res.changes > 0;
  },
};

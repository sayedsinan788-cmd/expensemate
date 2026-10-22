import { queryOne, execute } from '../config/database';

export interface PasswordResetTokenEntity {
  id: number;
  user_id: number;
  /** SHA-256 hash of the reset token. The raw token is never persisted. */
  token_hash: string;
  expires_at: string;
  used: number;
  created_at: string;
}

export const passwordResetRepository = {
  create(userId: number, tokenHash: string, expiresAt: string): PasswordResetTokenEntity {
    // Invalidate prior unused tokens for this user
    execute('UPDATE password_reset_tokens SET used = 1 WHERE user_id = ? AND used = 0', [userId]);

    const res = execute(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, used) VALUES (?, ?, ?, 0)',
      [userId, tokenHash, expiresAt]
    );

    const created = queryOne<PasswordResetTokenEntity>(
      'SELECT * FROM password_reset_tokens WHERE id = ?',
      [res.lastInsertRowId]
    );

    if (!created) {
      throw new Error('Failed to create password reset token record.');
    }

    return created;
  },

  findByTokenHash(tokenHash: string): PasswordResetTokenEntity | null {
    return queryOne<PasswordResetTokenEntity>(
      'SELECT * FROM password_reset_tokens WHERE token_hash = ?',
      [tokenHash.trim().toLowerCase()]
    );
  },

  markUsed(id: number): void {
    execute('UPDATE password_reset_tokens SET used = 1 WHERE id = ?', [id]);
  },

  /**
   * Removes spent and expired tokens.
   *
   * `expires_at` is an ISO-8601 UTC string while SQLite's CURRENT_TIMESTAMP
   * renders as 'YYYY-MM-DD HH:MM:SS', so the two cannot be compared as plain
   * text. Both sides are normalised through SQLite's date functions instead.
   */
  deleteExpired(): number {
    const res = execute(
      `DELETE FROM password_reset_tokens
       WHERE used = 1
          OR datetime(expires_at) IS NULL
          OR datetime(expires_at) <= datetime('now')`
    );
    return res.changes;
  },
};

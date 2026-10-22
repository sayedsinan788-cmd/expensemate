import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase, query, queryOne, execute } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';
import { runSeeds } from '../src/database/seed';

/**
 * `sql.js` serialises the database with `Database.export()`, which closes and
 * re-opens the underlying SQLite connection. SQLite resets connection-scoped
 * pragmas on every re-open, so `PRAGMA foreign_keys` silently drops back to OFF
 * after the first write unless it is re-applied. With foreign keys off, every
 * `ON DELETE CASCADE` in the schema stops firing and orphaned rows accumulate.
 */
describe('Database connection integrity', () => {
  beforeEach(async () => {
    await initDatabase();
    await runMigrations();
    await runSeeds();
  });

  afterEach(() => {
    closeDatabase();
  });

  it('keeps foreign key enforcement enabled across writes', () => {
    expect(query<{ foreign_keys: number }>('PRAGMA foreign_keys')[0].foreign_keys).toBe(1);

    execute('INSERT INTO users (name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?)', [
      'Foreign Key Probe',
      'fk-probe@expansemate.com',
      'not-a-real-hash',
      'user',
      '₹',
    ]);

    // The pragma must survive the export/reopen cycle that follows a write.
    expect(query<{ foreign_keys: number }>('PRAGMA foreign_keys')[0].foreign_keys).toBe(1);

    execute('DELETE FROM users WHERE email = ?', ['fk-probe@expansemate.com']);
  });

  it('cascades deletes to dependent rows', () => {
    const email = 'cascade-target@expansemate.com';
    execute('DELETE FROM users WHERE email = ?', [email]);

    execute('INSERT INTO users (name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?)', [
      'Cascade Target',
      email,
      'not-a-real-hash',
      'user',
      '₹',
    ]);

    const created = queryOne<{ id: number }>('SELECT id FROM users WHERE email = ?', [email]);
    expect(created).not.toBeNull();

    const category = queryOne<{ id: number }>('SELECT id FROM categories LIMIT 1');
    execute(
      'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
      [created!.id, 'expense', 10, category!.id, 'cascade probe', '2026-01-01']
    );
    expect(query('SELECT id FROM transactions WHERE user_id = ?', [created!.id])).toHaveLength(1);

    execute('DELETE FROM users WHERE id = ?', [created!.id]);

    const orphans = query<{ id: number }>('SELECT id FROM transactions WHERE user_id = ?', [created!.id]);
    expect(orphans).toHaveLength(0);
  });
});

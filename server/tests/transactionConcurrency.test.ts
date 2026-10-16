import { describe, it, expect, beforeAll } from 'vitest';
import { initDatabase, execute, queryOne, query } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';
import { transactionRepository } from '../src/repositories/transactionRepository';
import { transactionController } from '../src/controllers/transactionController';

const USER = 301;
const CATEGORY = 801;

/** Minimal Express Response double that records status + JSON body. */
function mockRes() {
  const res: any = { statusCode: 200, body: undefined };
  res.status = (code: number) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body: any) => {
    res.body = body;
    return res;
  };
  return res;
}

function mockReq(overrides: any = {}) {
  return {
    user: { id: USER, email: 'c@test.com', name: 'C', role: 'user', currency: '₹' },
    params: {},
    body: {},
    query: {},
    ...overrides,
  } as any;
}

describe('Transaction optimistic concurrency', () => {
  let txId: number;

  beforeAll(async () => {
    await initDatabase();
    await runMigrations();

    execute('DELETE FROM transactions');
    execute('DELETE FROM categories');
    execute('DELETE FROM users');

    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [USER, 'Concurrency User', 'c@test.com', 'h', 'user', '₹']
    );
    execute(
      "INSERT INTO categories (id, name, type, is_default) VALUES (?, 'Other Expenses', 'expense', 1)",
      [CATEGORY]
    );

    const created = transactionRepository.create(USER, {
      type: 'expense',
      amount: 100,
      category_id: CATEGORY,
      description: 'initial',
      transaction_date: '2026-10-16',
    });
    txId = created.id;
  });

  it('starts every transaction at version 1', () => {
    const tx = transactionRepository.findByIdAndUser(txId, USER)!;
    expect(tx.version).toBe(1);
  });

  it('increments the version on update', () => {
    const res = mockRes();
    transactionController.update(
      mockReq({ params: { id: String(txId) }, body: { amount: 150, version: 1 } }),
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.data.version).toBe(2);
    expect(res.body.data.amount).toBe(150);
  });

  it('rejects a stale update with 409 and returns the current record', () => {
    const res = mockRes();
    transactionController.update(
      mockReq({ params: { id: String(txId) }, body: { amount: 999, version: 1 } }),
      res
    );
    expect(res.statusCode).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
    expect(res.body.error.details.current.version).toBe(2);
    // The stale write must not have been applied.
    expect(transactionRepository.findByIdAndUser(txId, USER)!.amount).toBe(150);
  });

  it('allows updates when no version is supplied (backwards compatible)', () => {
    const res = mockRes();
    transactionController.update(
      mockReq({ params: { id: String(txId) }, body: { amount: 200 } }),
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.data.version).toBe(3);
  });

  it('rejects a stale delete with 409 and deletes on a fresh version', () => {
    const stale = mockRes();
    transactionController.delete(
      mockReq({ params: { id: String(txId) }, query: { version: '1' } }),
      stale
    );
    expect(stale.statusCode).toBe(409);
    expect(transactionRepository.findByIdAndUser(txId, USER)).not.toBeNull();

    const fresh = mockRes();
    transactionController.delete(
      mockReq({ params: { id: String(txId) }, query: { version: '3' } }),
      fresh
    );
    expect(fresh.statusCode).toBe(200);
    expect(transactionRepository.findByIdAndUser(txId, USER)).toBeNull();
  });
});

describe('Migration runner', () => {
  beforeAll(async () => {
    await initDatabase();
    await runMigrations();
  });

  it('is idempotent when run repeatedly', async () => {
    await expect(runMigrations()).resolves.toBeUndefined();
    await expect(runMigrations()).resolves.toBeUndefined();
  });

  it('records every migration file exactly once with no NULL rows', () => {
    const rows = query<{ name: string }>('SELECT name FROM schema_migrations');
    const names = rows.map((r) => r.name);
    expect(names).toContain('001_initial_schema.sql');
    expect(names).toContain('002_detected_expenses.sql');
    expect(names).toContain('003_transaction_version.sql');
    expect(names.every((n) => n !== null && n !== undefined)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });

  it('applies the version column from migration 003', () => {
    const cols = query<{ name: string }>('PRAGMA table_info(transactions)');
    expect(cols.some((c) => c.name === 'version')).toBe(true);
  });
});

import { describe, it, expect, beforeAll } from 'vitest';
import { initDatabase, execute, queryOne } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';
import { detectionService } from '../src/services/detectionService';
import { detectedExpenseRepository } from '../src/repositories/detectedExpenseRepository';
import { transactionRepository } from '../src/repositories/transactionRepository';

const USER_A = 201;
const USER_B = 202;

function ingestSample(dedupeKey: string) {
  return detectionService.ingest(USER_A, {
    amount: 249,
    currency: '₹',
    merchant: 'Cafe Coffee Day',
    transaction_date: '2026-10-16',
    suggested_category_name: 'Food & Dining',
    payment_method: 'UPI',
    source_app: 'com.phonepe.app',
    source_app_label: 'PhonePe',
    confidence: 'high',
    dedupe_key: dedupeKey,
    content_hash: `hash-${dedupeKey}`,
    parser_id: 'generic-payment-v1',
  });
}

describe('Automatic Expense Detection — server flow', () => {
  beforeAll(async () => {
    await initDatabase();
    await runMigrations();

    // Clean state (respecting FK order).
    execute('DELETE FROM transactions');
    execute('DELETE FROM detected_expenses');
    execute('DELETE FROM budgets');
    execute('DELETE FROM savings_goals');
    execute('DELETE FROM categories');
    execute('DELETE FROM users');

    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [USER_A, 'User A', 'a@test.com', 'h', 'user', '₹']
    );
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [USER_B, 'User B', 'b@test.com', 'h', 'user', '₹']
    );
    execute("INSERT INTO categories (id, name, type, is_default) VALUES (701, 'Food & Dining', 'expense', 1)");
    execute("INSERT INTO categories (id, name, type, is_default) VALUES (702, 'Transportation', 'expense', 1)");
    execute("INSERT INTO categories (id, name, type, is_default) VALUES (703, 'Other Expenses', 'expense', 1)");
  });

  it('ingests a valid detection as pending_review with a resolved category', () => {
    const { record, created } = ingestSample('det-flow-1');
    expect(created).toBe(true);
    expect(record.detection_status).toBe('pending_review');
    expect(record.amount).toBe(249);
    expect(record.merchant).toBe('Cafe Coffee Day');
    expect(record.category_id).toBe(701); // Food & Dining
  });

  it('rejects an empty dedupe key', () => {
    expect(() => ingestSample('')).toThrow(/dedupe_key/);
  });

  it('rejects a non-positive amount', () => {
    expect(() =>
      detectionService.ingest(USER_A, { amount: -5, dedupe_key: 'neg' })
    ).toThrow(/amount/);
  });

  it('deduplicates a repeated notification (same dedupe key)', () => {
    ingestSample('det-flow-repeat');
    const second = ingestSample('det-flow-repeat');
    expect(second.created).toBe(false);
    const rows = detectedExpenseRepository.find(USER_A).filter((r) => r.dedupe_key === 'det-flow-repeat');
    expect(rows.length).toBe(1);
  });

  it('updates an existing pending detection when a notification is revised', () => {
    detectionService.ingest(USER_A, {
      amount: 100,
      merchant: 'Store',
      suggested_category_name: 'Other',
      dedupe_key: 'det-flow-update',
    });
    const revised = detectionService.ingest(USER_A, {
      amount: 150,
      merchant: 'Big Store',
      suggested_category_name: 'Other',
      dedupe_key: 'det-flow-update',
    });
    expect(revised.created).toBe(false);
    expect(revised.record.amount).toBe(150);
    expect(revised.record.merchant).toBe('Big Store');
    expect(revised.record.detection_status).toBe('pending_review');
  });

  it('confirms a pending detection into the normal transaction history', () => {
    const { record } = ingestSample('det-flow-confirm');
    const result = detectionService.confirm(USER_A, record.id);
    expect(result.alreadyConfirmed).toBe(false);

    const tx = transactionRepository.findByIdAndUser(result.transactionId, USER_A);
    expect(tx).not.toBeNull();
    expect(tx!.source).toBe('auto_detected');
    expect(tx!.amount).toBe(249);
    expect(tx!.external_dedupe_key).toBe('det-flow-confirm');

    const detected = detectedExpenseRepository.findByIdAndUser(record.id, USER_A);
    expect(detected!.detection_status).toBe('confirmed');
    expect(detected!.confirmed_transaction_id).toBe(result.transactionId);
  });

  it('is idempotent — confirming twice does not create a duplicate expense', () => {
    const { record } = ingestSample('det-flow-idem');
    const first = detectionService.confirm(USER_A, record.id);
    const second = detectionService.confirm(USER_A, record.id);
    expect(second.alreadyConfirmed).toBe(true);
    expect(second.transactionId).toBe(first.transactionId);

    const txs = transactionRepository.find(USER_A, { search: '' });
    const matching = txs.transactions.filter((t) => t.external_dedupe_key === 'det-flow-idem');
    expect(matching.length).toBe(1);
  });

  it('allows editing a pending detection before confirmation', () => {
    const { record } = ingestSample('det-flow-edit');
    const updated = detectionService.update(USER_A, record.id, {
      amount: 300,
      merchant: 'Edited Merchant',
      category_id: 702,
    });
    expect(updated.amount).toBe(300);
    expect(updated.merchant).toBe('Edited Merchant');
    expect(updated.category_id).toBe(702);
  });

  it('dismisses a detection without creating an expense', () => {
    const { record } = ingestSample('det-flow-dismiss');
    const dismissed = detectionService.dismiss(USER_A, record.id);
    expect(dismissed.detection_status).toBe('dismissed');
    expect(transactionRepository.findByDedupeKey(USER_A, 'det-flow-dismiss')).toBeNull();
  });

  it('cannot dismiss a detection that is already confirmed', () => {
    const { record } = ingestSample('det-flow-conflict');
    detectionService.confirm(USER_A, record.id);
    expect(() => detectionService.dismiss(USER_A, record.id)).toThrow(/already_confirmed/i);
  });

  it('leaves a detection pending when confirmation fails validation (sync failure safety)', () => {
    const { record } = detectionService.ingest(USER_A, {
      amount: null,
      merchant: 'No Amount Merchant',
      suggested_category_name: 'Other',
      dedupe_key: 'det-flow-noamount',
    });
    expect(() => detectionService.confirm(USER_A, record.id)).toThrow(/amount/);
    const still = detectedExpenseRepository.findByIdAndUser(record.id, USER_A);
    expect(still!.detection_status).toBe('pending_review');
  });

  it('enforces ownership — User B cannot see or confirm User A detections', () => {
    const { record } = ingestSample('det-flow-ownership');
    expect(detectedExpenseRepository.findByIdAndUser(record.id, USER_B)).toBeNull();
    expect(() => detectionService.confirm(USER_B, record.id)).toThrow(/NOT_FOUND/);
    expect(() => detectionService.dismiss(USER_B, record.id)).toThrow(/NOT_FOUND/);
  });

  it('persists detections across reads (server restart safety)', () => {
    const { record } = ingestSample('det-flow-persist');
    // A fresh repository read returns the stored row (as it would after restart).
    const reread = detectedExpenseRepository.findByDedupeKey(USER_A, 'det-flow-persist');
    expect(reread).not.toBeNull();
    expect(reread!.id).toBe(record.id);
  });

  it('reports per-status counts', () => {
    const counts = detectedExpenseRepository.countByStatus(USER_A);
    expect(counts.pending_review).toBeGreaterThanOrEqual(2);
    expect(counts.confirmed).toBeGreaterThanOrEqual(3);
    expect(counts.dismissed).toBeGreaterThanOrEqual(1);
  });

  it('clears only pending and dismissed records, keeping confirmed ones', () => {
    const cleared = detectedExpenseRepository.deleteByStatus(USER_A, 'pending_review');
    expect(cleared).toBeGreaterThan(0);
    const remaining = detectedExpenseRepository.find(USER_A, 'pending_review');
    expect(remaining.length).toBe(0);
    const confirmedKept = detectedExpenseRepository.find(USER_A, 'confirmed');
    expect(confirmedKept.length).toBeGreaterThan(0);
  });

  it('confirmed detected expenses count toward spending totals', () => {
    const totals = transactionRepository.getTotalsByUser(USER_A);
    expect(totals.totalExpenses).toBeGreaterThan(0);
  });
});

import { describe, it, expect, beforeAll } from 'vitest';
import { initDatabase, execute, queryOne } from '../src/config/database';
import { transactionRepository } from '../src/repositories/transactionRepository';
import { budgetRepository } from '../src/repositories/budgetRepository';
import { savingsGoalRepository } from '../src/repositories/savingsGoalRepository';
import { runMigrations } from '../src/database/migrate';

describe('Financial Calculations & Ownership Unit Tests', () => {
  beforeAll(async () => {
    await initDatabase();
    await runMigrations();

    // Clean tables for clean test state
    execute('DELETE FROM transactions');
    execute('DELETE FROM budgets');
    execute('DELETE FROM savings_goals');
    execute('DELETE FROM categories');
    execute('DELETE FROM users');

    // Create test user A and test user B
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [101, 'User Alpha', 'alpha@test.com', 'dummyhash', 'user', '₹']
    );
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [102, 'User Beta', 'beta@test.com', 'dummyhash', 'user', '₹']
    );

    // Create category
    execute(
      'INSERT INTO categories (id, name, type, is_default) VALUES (?, ?, ?, 1)',
      [501, 'Dining', 'expense']
    );
    execute(
      'INSERT INTO categories (id, name, type, is_default) VALUES (?, ?, ?, 1)',
      [502, 'Income Stream', 'income']
    );
  });

  it('calculates totals correctly and isolates records between users', () => {
    // Add transactions for User Alpha
    transactionRepository.create(101, {
      type: 'income',
      amount: 10000,
      category_id: 502,
      transaction_date: '2026-10-01',
    });
    transactionRepository.create(101, {
      type: 'expense',
      amount: 3000,
      category_id: 501,
      transaction_date: '2026-10-05',
    });

    // Add transaction for User Beta
    transactionRepository.create(102, {
      type: 'expense',
      amount: 1500,
      category_id: 501,
      transaction_date: '2026-10-06',
    });

    const alphaTotals = transactionRepository.getTotalsByUser(101);
    expect(alphaTotals.totalIncome).toBe(10000);
    expect(alphaTotals.totalExpenses).toBe(3000);
    expect(alphaTotals.balance).toBe(7000);

    const betaTotals = transactionRepository.getTotalsByUser(102);
    expect(betaTotals.totalIncome).toBe(0);
    expect(betaTotals.totalExpenses).toBe(1500);
    expect(betaTotals.balance).toBe(-1500);
  });

  it('calculates budget spent and remaining percentage correctly', () => {
    const budget = budgetRepository.create(101, {
      category_id: 501,
      amount: 5000,
      period: 'monthly',
      start_date: '2026-10-01',
      end_date: '2026-10-31',
    });

    const retrieved = budgetRepository.findByIdAndUser(budget.id, 101);
    expect(retrieved).not.toBeNull();
    // User Alpha spent 3000 on Dining in October
    expect(retrieved!.spent).toBe(3000);
    expect(retrieved!.remaining).toBe(2000);
    expect(retrieved!.percentage).toBe(60);
  });

  it('calculates savings goal progress percentage correctly', () => {
    const goal = savingsGoalRepository.create(101, {
      name: 'Emergency Fund',
      target_amount: 20000,
      current_amount: 5000,
    });

    const retrieved = savingsGoalRepository.findByIdAndUser(goal.id, 101);
    expect(retrieved).not.toBeNull();
    expect(retrieved!.remaining).toBe(15000);
    expect(retrieved!.percentage).toBe(25);
  });

  it('enforces ownership: User Alpha cannot access or delete User Beta transaction', () => {
    const betaTx = transactionRepository.create(102, {
      type: 'expense',
      amount: 500,
      category_id: 501,
      transaction_date: '2026-10-10',
    });

    // Attempt retrieval by User Alpha
    const crossAccess = transactionRepository.findByIdAndUser(betaTx.id, 101);
    expect(crossAccess).toBeNull();

    // Attempt deletion by User Alpha
    const deleteAttempt = transactionRepository.delete(betaTx.id, 101);
    expect(deleteAttempt).toBe(false);

    // Verify it still exists for Beta
    const verifyExists = transactionRepository.findByIdAndUser(betaTx.id, 102);
    expect(verifyExists).not.toBeNull();
  });
});

import { describe, it, expect, beforeAll, vi } from 'vitest';
import { initDatabase, execute } from '../src/config/database';
import { runMigrations } from '../src/database/migrate';
import { transactionRepository } from '../src/repositories/transactionRepository';
import { budgetRepository } from '../src/repositories/budgetRepository';
import { savingsGoalRepository } from '../src/repositories/savingsGoalRepository';
import { detectedExpenseRepository } from '../src/repositories/detectedExpenseRepository';
import { financialContextService } from '../src/services/financialContextService';
import { buildPersonalizedSystemInstruction } from '../src/ai/prompts/financialPrompts';
import { aiController } from '../src/controllers/aiController';
import * as aiProviders from '../src/ai/providers';
import { MockFinancialProvider } from '../src/ai/providers/mockProvider';

describe('Personalized AI Financial Context & Security Suite', () => {
  const USER_ALICE_ID = 201;
  const USER_BOB_ID = 202;
  const USER_CHARLIE_ID = 203; // Zero-data user

  beforeAll(async () => {
    vi.spyOn(aiProviders, 'getAIProvider').mockReturnValue(new MockFinancialProvider());
    await initDatabase();
    await runMigrations();

    // Clean tables for isolated tests
    execute('DELETE FROM transactions');
    execute('DELETE FROM budgets');
    execute('DELETE FROM savings_goals');
    execute('DELETE FROM detected_expenses');
    execute('DELETE FROM categories');
    execute('DELETE FROM users');

    // Create users
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [USER_ALICE_ID, 'Alice Finance', 'alice@test.com', 'dummyhash', 'user', '₹']
    );
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [USER_BOB_ID, 'Bob Deficit', 'bob@test.com', 'dummyhash', 'user', '₹']
    );
    execute(
      'INSERT INTO users (id, name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [USER_CHARLIE_ID, 'Charlie Newbie', 'charlie@test.com', 'dummyhash', 'user', '₹']
    );

    // Create categories
    execute(
      'INSERT INTO categories (id, name, type, is_default) VALUES (?, ?, ?, 1)',
      [601, 'Salary', 'income']
    );
    execute(
      'INSERT INTO categories (id, name, type, is_default) VALUES (?, ?, ?, 1)',
      [602, 'Rent & Housing', 'expense']
    );
    execute(
      'INSERT INTO categories (id, name, type, is_default) VALUES (?, ?, ?, 1)',
      [603, 'Groceries & Food', 'expense']
    );
    execute(
      'INSERT INTO categories (id, name, type, is_default) VALUES (?, ?, ?, 1)',
      [604, 'Electronics & Gear', 'expense']
    );

    // Get current month dates
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const today = `${year}-${month}-15`;
    const startOfMonth = `${year}-${month}-01`;
    const endOfMonth = `${year}-${month}-28`;

    // --- ALICE: Healthy Finances ---
    // Confirmed Monthly Income: ₹75,000
    transactionRepository.create(USER_ALICE_ID, {
      type: 'income',
      amount: 75000,
      category_id: 601,
      description: 'Monthly Salary',
      transaction_date: today,
    });

    // Confirmed Monthly Expenses: ₹25,000 (Rent: ₹15,000, Groceries: ₹10,000)
    transactionRepository.create(USER_ALICE_ID, {
      type: 'expense',
      amount: 15000,
      category_id: 602,
      description: 'Apartment Rent',
      transaction_date: today,
    });
    transactionRepository.create(USER_ALICE_ID, {
      type: 'expense',
      amount: 10000,
      category_id: 603,
      description: 'Monthly Groceries',
      transaction_date: today,
    });

    // Active Budget: Groceries ₹12,000 limit, ₹10,000 spent
    budgetRepository.create(USER_ALICE_ID, {
      category_id: 603,
      amount: 12000,
      period: 'monthly',
      start_date: startOfMonth,
      end_date: endOfMonth,
    });

    // Savings Goals: Emergency Fund (Target ₹100,000, Saved ₹30,000)
    savingsGoalRepository.create(USER_ALICE_ID, {
      name: 'Emergency Fund',
      target_amount: 100000,
      current_amount: 30000,
    });

    // Pending Detected Expense: ₹3,000 electricity bill
    detectedExpenseRepository.upsert(USER_ALICE_ID, {
      amount: 3000,
      currency: 'INR',
      merchant: 'Power Utility Corp',
      transaction_date: today,
      category_id: 602,
      suggested_category_name: 'Rent & Housing',
      payment_method: 'UPI',
      source_app: 'com.phonepe.app',
      source_app_label: 'PhonePe',
      confidence: 'high',
      dedupe_key: 'alice-bill-001',
      content_hash: 'hash-001',
      parser_id: 'phonepe',
    });

    // --- BOB: Monthly Deficit ---
    // Income: ₹20,000, Expenses: ₹30,000
    transactionRepository.create(USER_BOB_ID, {
      type: 'income',
      amount: 20000,
      category_id: 601,
      description: 'Freelance Payout',
      transaction_date: today,
    });
    transactionRepository.create(USER_BOB_ID, {
      type: 'expense',
      amount: 30000,
      category_id: 604,
      description: 'Credit Card Bill',
      transaction_date: today,
    });
  });

  describe('Backend Financial Context Calculation', () => {
    it('correctly calculates income, expenses, net surplus, and savings rate for Alice', () => {
      const summary = financialContextService.getFinancialSummary(USER_ALICE_ID, '₹');
      const { metrics } = summary;

      expect(metrics.monthlyIncome).toBe(75000);
      expect(metrics.monthlyExpenses).toBe(25000);
      expect(metrics.netMonthlySurplus).toBe(50000); // 75k - 25k
      expect(metrics.savingsRate).toBe(67); // round((50k / 75k) * 100) = 67%
      expect(metrics.cumulativeNetSavings).toBe(50000);
      expect(metrics.hasIncomeRecords).toBe(true);
      expect(metrics.hasExpenseRecords).toBe(true);
    });

    it('correctly aggregates active budgets and remaining headroom for Alice', () => {
      const summary = financialContextService.getFinancialSummary(USER_ALICE_ID, '₹');
      const { metrics } = summary;

      expect(metrics.activeBudgetCount).toBe(1);
      expect(metrics.totalBudgetLimit).toBe(12000);
      expect(metrics.totalBudgetSpent).toBe(10000);
      expect(metrics.totalBudgetRemaining).toBe(2000);
      expect(metrics.hasBudgets).toBe(true);
    });

    it('correctly computes savings goals targets and allocated amounts for Alice', () => {
      const summary = financialContextService.getFinancialSummary(USER_ALICE_ID, '₹');
      const { metrics } = summary;

      expect(metrics.activeGoalsCount).toBe(1);
      expect(metrics.totalSavingsTarget).toBe(100000);
      expect(metrics.totalSavingsAllocated).toBe(30000);
      expect(metrics.totalSavingsRemainingNeeded).toBe(70000);
      expect(metrics.hasGoals).toBe(true);
    });

    it('accounts for pending detected expenses in the liquid discretionary buffer', () => {
      const summary = financialContextService.getFinancialSummary(USER_ALICE_ID, '₹');
      const { metrics } = summary;

      expect(metrics.pendingDetectedCount).toBe(1);
      expect(metrics.pendingDetectedAmount).toBe(3000);
      // Net surplus: 50,000. Buffer after pending commitments: 50,000 - 3,000 = 47,000
      expect(metrics.liquidDiscretionaryBuffer).toBe(47000);
    });

    it('detects and flags monthly cash deficit for Bob', () => {
      const summary = financialContextService.getFinancialSummary(USER_BOB_ID, '₹');
      const { metrics } = summary;

      expect(metrics.monthlyIncome).toBe(20000);
      expect(metrics.monthlyExpenses).toBe(30000);
      expect(metrics.netMonthlySurplus).toBe(-10000);
      expect(metrics.liquidDiscretionaryBuffer).toBe(0); // cannot be negative
      expect(summary.text).toContain('DEFICIT WARNING');
    });

    it('handles zero-data user Charlie safely without NaN or crashes', () => {
      const summary = financialContextService.getFinancialSummary(USER_CHARLIE_ID, '₹');
      const { metrics } = summary;

      expect(metrics.monthlyIncome).toBe(0);
      expect(metrics.monthlyExpenses).toBe(0);
      expect(metrics.netMonthlySurplus).toBe(0);
      expect(metrics.savingsRate).toBe(0);
      expect(metrics.activeBudgetCount).toBe(0);
      expect(metrics.activeGoalsCount).toBe(0);
      expect(metrics.hasIncomeRecords).toBe(false);
      expect(metrics.hasExpenseRecords).toBe(false);
      expect(metrics.hasBudgets).toBe(false);
      expect(metrics.hasGoals).toBe(false);
    });
  });

  describe('Server-Side User Isolation & Privacy', () => {
    it('ensures Bob cannot see any of Alice financial figures', () => {
      const aliceSummary = financialContextService.getFinancialSummary(USER_ALICE_ID, '₹');
      const bobSummary = financialContextService.getFinancialSummary(USER_BOB_ID, '₹');

      // Alice numbers must not appear anywhere in Bob's summary
      expect(bobSummary.metrics.monthlyIncome).not.toBe(aliceSummary.metrics.monthlyIncome);
      expect(bobSummary.text).not.toContain('75,000');
      expect(bobSummary.text).not.toContain('Emergency Fund');
      expect(bobSummary.text).not.toContain('Power Utility Corp');

      // Bob's numbers must not appear in Alice's summary
      expect(aliceSummary.text).not.toContain('Credit Card Bill');
      expect(aliceSummary.text).not.toContain('20,000');
    });

    it('ensures Charlie summary contains zero records from Alice or Bob', () => {
      const charlieSummary = financialContextService.getFinancialSummary(USER_CHARLIE_ID, '₹');

      expect(charlieSummary.metrics.monthlyIncome).toBe(0);
      expect(charlieSummary.metrics.monthlyExpenses).toBe(0);
      expect(charlieSummary.text).toContain('Confirmed Income Records: None recorded');
      expect(charlieSummary.text).toContain('Active Budgets Configured: No');
    });
  });

  describe('Prompt Engineering & AI Affordability Rules', () => {
    it('builds system instruction containing confirmed snapshot and strict affordability rules', () => {
      const summary = financialContextService.getFinancialSummary(USER_ALICE_ID, '₹');
      const prompt = buildPersonalizedSystemInstruction(summary.text, '₹');

      // Verified figures present
      expect(prompt).toContain('₹75,000');
      expect(prompt).toContain('₹50,000');
      expect(prompt).toContain('Emergency Fund');

      // Responsible financial advice rules
      expect(prompt).toContain('NEVER claim a purchase is affordable simply because monthly income exceeds its price');
      expect(prompt).toContain('Green Light');
      expect(prompt).toContain('Yellow Light');
      expect(prompt).toContain('Red Light');
      expect(prompt).toContain('MISSING PRICE');
      expect(prompt).toContain('EMERGENCY RESERVES');

      // Safety & privacy constraints
      expect(prompt).toContain('strictly an advisory assistant');
      expect(prompt).toContain('CANNOT create, edit, or delete transactions');
      expect(prompt).toContain('NEVER ask for passwords');
    });
  });

  describe('AI Controller Chat Integration & Authentication Enforcement', () => {
    it('rejects unauthenticated requests with 401', async () => {
      let statusCode = 0;
      let jsonBody: any = null;

      const fakeReq: any = {
        user: undefined,
        body: { message: 'Can I afford a laptop this month?' },
      };
      const fakeRes: any = {
        status: (code: number) => {
          statusCode = code;
          return fakeRes;
        },
        json: (data: any) => {
          jsonBody = data;
          return fakeRes;
        },
      };

      await aiController.chat(fakeReq, fakeRes);
      expect(statusCode).toBe(401);
      expect(jsonBody.error.code).toBe('UNAUTHORIZED');
    });

    it('attaches personalized financial context and ignores client-submitted userId', async () => {
      let statusCode = 0;
      let jsonBody: any = null;

      // Malicious attempt: client sends body with userId = Bob (202), but authenticated token is Alice (201)
      const fakeReq: any = {
        user: { id: USER_ALICE_ID, currency: '₹' },
        body: {
          message: 'Can I afford a ₹45,000 laptop this month?',
          userId: USER_BOB_ID, // Should be ignored
        },
      };
      const fakeRes: any = {
        status: (code: number) => {
          statusCode = code;
          return fakeRes;
        },
        json: (data: any) => {
          jsonBody = data;
          return fakeRes;
        },
        setHeader: () => {},
      };

      await aiController.chat(fakeReq, fakeRes);
      expect(statusCode).toBe(200);
      expect(jsonBody.success).toBe(true);
      expect(jsonBody.data.financialContextAttached).toBe(true);

      // Verify that Alice's numbers were used, not Bob's
      expect(jsonBody.data.metrics.monthlyIncome).toBe(75000);
      expect(jsonBody.data.metrics.netMonthlySurplus).toBe(50000);
      expect(jsonBody.data.reply).toBeDefined();
    });

    it('returns user financial context via getFinancialContext endpoint', () => {
      let statusCode = 0;
      let jsonBody: any = null;

      const fakeReq: any = {
        user: { id: USER_ALICE_ID, currency: '₹' },
      };
      const fakeRes: any = {
        status: (code: number) => {
          statusCode = code;
          return fakeRes;
        },
        json: (data: any) => {
          jsonBody = data;
          return fakeRes;
        },
      };

      aiController.getFinancialContext(fakeReq, fakeRes);
      expect(statusCode).toBe(200);
      expect(jsonBody.data.metrics.monthlyIncome).toBe(75000);
      expect(jsonBody.data.text).toContain('CONFIRMED USER FINANCIAL SNAPSHOT');
    });
  });
});

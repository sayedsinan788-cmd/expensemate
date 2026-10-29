import bcrypt from 'bcryptjs';
import { initDatabase, getActiveDbPath, queryOne, execute } from '../config/database';
import { runMigrations } from './migrate';
import { logger } from '../utils/logger';

const DEFAULT_ADMIN_EMAIL = 'admin@expensemate.com';
const DEFAULT_ADMIN_PASSWORD = 'Admin@123';
const DEFAULT_ADMIN_NAME = 'System Administrator';

interface AdminSeedResult {
  email: string;
  created: boolean;
  roleVerified: boolean;
  passwordVerified: boolean;
}

/**
 * Reads the deployment-configured administrator credentials. Both variables
 * must be present together; a half-configured pair is never used to create an
 * account. Values are never logged.
 */
function getConfiguredAdmin(): { email: string; password: string } | null {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email && !password) return null;

  if (!email || !password) {
    logger.warn(
      '[admin-seed] ADMIN_EMAIL and ADMIN_PASSWORD must both be set; configured administrator seed skipped.'
    );
    return null;
  }

  return { email, password };
}

/**
 * Creates the administrator account when it is missing and verifies its role
 * and password hash when it already exists.
 *
 * Existing credentials are never overwritten: repeated initialization cannot
 * reset a password that an operator changed through the app. An existing
 * non-admin account is only promoted after the configured password is verified
 * against its stored hash, so administrator access is never granted from an
 * email address alone.
 */
export function ensureAdminAccount(target: {
  email: string;
  password: string;
  name: string;
}): AdminSeedResult {
  const email = target.email.trim().toLowerCase();
  const existing = queryOne<{ id: number; role: string; password_hash: string }>(
    'SELECT id, role, password_hash FROM users WHERE lower(email) = ?',
    [email]
  );

  if (!existing) {
    const password_hash = bcrypt.hashSync(target.password, bcrypt.genSaltSync(10));
    execute(
      'INSERT INTO users (name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?)',
      [target.name, email, password_hash, 'admin', '₹']
    );
    logger.info('[admin-seed] Administrator account created.', { role: 'admin' });
    logger.info('[admin-seed] Administrator role verified.', { role: 'admin' });
    logger.info('[admin-seed] Administrator password hash verification passed.');
    return { email, created: true, roleVerified: true, passwordVerified: true };
  }

  const passwordVerified = bcrypt.compareSync(target.password, existing.password_hash);
  let roleVerified = existing.role === 'admin';

  if (!roleVerified && passwordVerified) {
    execute(
      "UPDATE users SET role = 'admin', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [existing.id]
    );
    roleVerified = true;
    logger.info('[admin-seed] Administrator role granted to existing account after password verification.', {
      role: 'admin',
    });
  }

  logger.info(
    `[admin-seed] Administrator account found (created=false, role=${roleVerified ? 'admin' : 'not-admin'}).`
  );
  logger.info(
    `[admin-seed] Administrator password hash verification ${passwordVerified ? 'passed' : 'failed'}.`
  );

  if (!roleVerified) {
    logger.warn(
      '[admin-seed] Administrator role verification failed; the existing account was left unchanged.',
      { role: existing.role }
    );
  } else if (!passwordVerified) {
    logger.warn(
      '[admin-seed] Stored password does not match ADMIN_PASSWORD; existing credentials were left unchanged.'
    );
  }

  return { email, created: false, roleVerified, passwordVerified };
}

export async function runSeeds(): Promise<void> {
  await initDatabase();
  logger.info('Database initialization completed.', { path: getActiveDbPath() });
  await runMigrations();
  logger.info('Database migrations completed.');

  console.log('Seeding initial data...');

  const defaultCategories = [
    // Expense Categories
    { name: 'Food & Dining', type: 'expense', icon: 'Utensils', color: '#f97316' },
    { name: 'Groceries', type: 'expense', icon: 'ShoppingCart', color: '#84cc16' },
    { name: 'Housing & Rent', type: 'expense', icon: 'Home', color: '#06b6d4' },
    { name: 'Transportation', type: 'expense', icon: 'Bus', color: '#3b82f6' },
    { name: 'Utilities', type: 'expense', icon: 'Zap', color: '#eab308' },
    { name: 'Entertainment', type: 'expense', icon: 'Film', color: '#a855f7' },
    { name: 'Education & Books', type: 'expense', icon: 'BookOpen', color: '#ec4899' },
    { name: 'Healthcare', type: 'expense', icon: 'HeartPulse', color: '#ef4444' },
    { name: 'Shopping & Electronics', type: 'expense', icon: 'ShoppingBag', color: '#14b8a6' },
    { name: 'Personal Care', type: 'expense', icon: 'Sparkles', color: '#6366f1' },
    { name: 'Other Expenses', type: 'expense', icon: 'MoreHorizontal', color: '#64748b' },

    // Income Categories
    { name: 'Salary', type: 'income', icon: 'Briefcase', color: '#10b981' },
    { name: 'Freelance & Projects', type: 'income', icon: 'Laptop', color: '#059669' },
    { name: 'Stipend / Allowance', type: 'income', icon: 'GraduationCap', color: '#14b8a6' },
    { name: 'Investments & Returns', type: 'income', icon: 'TrendingUp', color: '#0284c7' },
    { name: 'Gifts & Rewards', type: 'income', icon: 'Gift', color: '#d946ef' },
    { name: 'Other Income', type: 'income', icon: 'PlusCircle', color: '#10b981' },
  ];

  for (const cat of defaultCategories) {
    const existing = queryOne(
      'SELECT id FROM categories WHERE name = ? AND type = ? AND user_id IS NULL',
      [cat.name, cat.type]
    );
    if (!existing) {
      execute(
        'INSERT INTO categories (name, type, icon, color, is_default, user_id) VALUES (?, ?, ?, ?, 1, NULL)',
        [cat.name, cat.type, cat.icon, cat.color]
      );
    }
  }

  // 2. Seed Admin and Demo User
  const salt = bcrypt.genSaltSync(10);
  const demoHash = bcrypt.hashSync('Demo@123', salt);

  // Deployment-configured administrator (ADMIN_EMAIL / ADMIN_PASSWORD). On a
  // fresh database this is the account operators sign in with; on an existing
  // database its credentials are verified but never overwritten.
  const configuredAdmin = getConfiguredAdmin();
  if (configuredAdmin) {
    ensureAdminAccount({
      email: configuredAdmin.email,
      password: configuredAdmin.password,
      name: 'Administrator',
    });
  }

  // Keep the built-in demo administrator available for local/demo use. Skip it
  // when the configured administrator uses the same address so the two seed
  // paths cannot conflict.
  if (!configuredAdmin || configuredAdmin.email !== DEFAULT_ADMIN_EMAIL) {
    ensureAdminAccount({
      email: DEFAULT_ADMIN_EMAIL,
      password: DEFAULT_ADMIN_PASSWORD,
      name: DEFAULT_ADMIN_NAME,
    });
  }

  logger.info('[admin-seed] Administrator seeding completed.', {
    configuredAdmin: Boolean(configuredAdmin),
  });

  let demoUser = queryOne<{ id: number }>('SELECT id FROM users WHERE email = ?', ['demo@expensemate.com']);
  if (!demoUser) {
    const res = execute(
      'INSERT INTO users (name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?)',
      ['Rahul Sharma', 'demo@expensemate.com', demoHash, 'user', '₹']
    );
    demoUser = { id: res.lastInsertRowId };
  }

  const existingSinan = queryOne('SELECT id FROM users WHERE email = ?', ['sayedsinan4477@gmail.com']);
  if (!existingSinan) {
    execute(
      'INSERT INTO users (name, email, password_hash, role, currency) VALUES (?, ?, ?, ?, ?)',
      ['sayed muhammad sinan', 'sayedsinan4477@gmail.com', demoHash, 'user', '₹']
    );
  }

  if (demoUser && demoUser.id) {
    const demoId = demoUser.id;
    const txCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM transactions WHERE user_id = ?', [demoId]);

    if (txCount && txCount.count === 0) {
      console.log('Seeding demo transactions, budgets, and savings goals for demo user...');

      const getCatId = (name: string, type: string) => {
        const row = queryOne<{ id: number }>('SELECT id FROM categories WHERE name = ? AND type = ?', [name, type]);
        return row ? row.id : 1;
      };

      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const startOfMonth = `${year}-${month}-01`;
      const endOfMonth = `${year}-${month}-28`;

      // Transactions
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'income', 25000, getCatId('Salary', 'income'), 'Monthly Software Internship Stipend', `${year}-${month}-01`]
      );
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'income', 6000, getCatId('Freelance & Projects', 'income'), 'Frontend Landing Page Gig', `${year}-${month}-05`]
      );
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'income', 1500, getCatId('Gifts & Rewards', 'income'), 'Birthday Gift from Uncle', `${year}-${month}-10`]
      );

      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'expense', 8500, getCatId('Housing & Rent', 'expense'), 'Hostel / Apartment Room Share', `${year}-${month}-02`]
      );
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'expense', 3200, getCatId('Groceries', 'expense'), 'Supermarket Monthly Supplies', `${year}-${month}-03`]
      );
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'expense', 1800, getCatId('Food & Dining', 'expense'), 'Dinner with Project Group', `${year}-${month}-06`]
      );
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'expense', 950, getCatId('Transportation', 'expense'), 'Metro Monthly Smartcard Recharge', `${year}-${month}-07`]
      );
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'expense', 600, getCatId('Utilities', 'expense'), 'High-speed Fiber Internet Bill', `${year}-${month}-08`]
      );
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'expense', 1400, getCatId('Education & Books', 'expense'), 'Data Structures & Algorithms Book', `${year}-${month}-09`]
      );
      execute(
        'INSERT INTO transactions (user_id, type, amount, category_id, description, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'expense', 550, getCatId('Entertainment', 'expense'), 'Weekend Movie and Popcorn', `${year}-${month}-12`]
      );

      // Budgets
      execute(
        'INSERT INTO budgets (user_id, category_id, amount, period, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, getCatId('Food & Dining', 'expense'), 4000, 'monthly', startOfMonth, endOfMonth]
      );
      execute(
        'INSERT INTO budgets (user_id, category_id, amount, period, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, getCatId('Groceries', 'expense'), 5000, 'monthly', startOfMonth, endOfMonth]
      );
      execute(
        'INSERT INTO budgets (user_id, category_id, amount, period, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, getCatId('Transportation', 'expense'), 2000, 'monthly', startOfMonth, endOfMonth]
      );
      execute(
        'INSERT INTO budgets (user_id, category_id, amount, period, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, getCatId('Entertainment', 'expense'), 1500, 'monthly', startOfMonth, endOfMonth]
      );

      // Savings Goals
      execute(
        'INSERT INTO savings_goals (user_id, name, target_amount, current_amount, target_date, color) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'Emergency Fund (3 Months)', 30000, 18500, `${year}-12-31`, '#10b981']
      );
      execute(
        'INSERT INTO savings_goals (user_id, name, target_amount, current_amount, target_date, color) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'Development Laptop (MacBook M3)', 85000, 34000, `${year + 1}-03-31`, '#6366f1']
      );
      execute(
        'INSERT INTO savings_goals (user_id, name, target_amount, current_amount, target_date, color) VALUES (?, ?, ?, ?, ?, ?)',
        [demoId, 'Cloud Architect Certification', 15000, 9500, `${year}-11-30`, '#06b6d4']
      );
    }

    // Seed demo detected (pending review) expenses so the Automatic Expense
    // Detection review UI can be demonstrated in the browser. On a real
    // Android device these rows are created from sanitized notification data.
    const detectedCount = queryOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM detected_expenses WHERE user_id = ?',
      [demoId]
    );
    if (detectedCount && detectedCount.count === 0) {
      const nowDate = new Date();
      const year = nowDate.getFullYear();
      const month = String(nowDate.getMonth() + 1).padStart(2, '0');
      const sampleDetections = [
        {
          amount: 249.0,
          merchant: 'Cafe Coffee Day',
          suggested: 'Food & Dining',
          app: 'com.phonepe.app',
          label: 'PhonePe',
          confidence: 'high',
          key: 'seed-demo-detection-1',
          date: `${year}-${month}-14`,
        },
        {
          amount: 118.0,
          merchant: 'Uber Ride',
          suggested: 'Transportation',
          app: 'com.google.android.apps.nbu.paisa.user',
          label: 'Google Pay',
          confidence: 'medium',
          key: 'seed-demo-detection-2',
          date: `${year}-${month}-15`,
        },
      ];

      for (const d of sampleDetections) {
        const cat = queryOne<{ id: number }>(
          'SELECT id FROM categories WHERE name = ? AND type = ?',
          [d.suggested, 'expense']
        );
        execute(
          `INSERT INTO detected_expenses
             (user_id, amount, currency, merchant, transaction_date, category_id,
              suggested_category_name, payment_method, source_app, source_app_label,
              detection_status, confidence, dedupe_key, content_hash, parser_id)
           VALUES (?, ?, '₹', ?, ?, ?, ?, 'UPI', ?, ?, 'pending_review', ?, ?, NULL, 'generic-payment-v1')`,
          [
            demoId,
            d.amount,
            d.merchant,
            d.date,
            cat ? cat.id : null,
            d.suggested,
            d.app,
            d.label,
            d.confidence,
            d.key,
          ]
        );
      }
    }
  }

  console.log('Database seeded successfully.');
}

if (require.main === module) {
  runSeeds().then(() => {
    console.log('Seed finished.');
  });
}

import fs from 'fs';
import path from 'path';
import { initDatabase, persistDatabase, query } from '../config/database';

/**
 * Applies SQL migration files exactly once, in filename order.
 *
 * Each migration runs inside its own transaction: if any statement fails the
 * whole file is rolled back, so the database is never left half-migrated. This
 * is what prevents the class of bug where `ALTER TABLE ADD COLUMN` succeeds but
 * a later statement fails and the migration is never recorded — which used to
 * make the next startup crash on a duplicate column.
 *
 * Applied migrations are recorded in `schema_migrations`. As a safety net for
 * legacy databases that had a non-idempotent migration applied before this
 * tracking existed, a `duplicate column name` error is treated as
 * "already applied" and the migration is recorded instead of crashing.
 */
const EMBEDDED_MIGRATIONS: { name: string; sql: string }[] = [
  {
    name: '001_initial_schema.sql',
    sql: `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
  currency TEXT NOT NULL DEFAULT '₹',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  icon TEXT NOT NULL DEFAULT 'tag',
  color TEXT NOT NULL DEFAULT '#64748b',
  is_default INTEGER NOT NULL DEFAULT 1,
  user_id INTEGER NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  amount REAL NOT NULL CHECK(amount > 0),
  category_id INTEGER NOT NULL,
  description TEXT DEFAULT '',
  transaction_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions(user_id, transaction_date);
CREATE INDEX IF NOT EXISTS idx_transactions_user_category ON transactions(user_id, category_id);

CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  amount REAL NOT NULL CHECK(amount > 0),
  period TEXT NOT NULL DEFAULT 'monthly' CHECK(period IN ('monthly', 'weekly')),
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_period ON budgets(user_id, start_date, end_date);

CREATE TABLE IF NOT EXISTS savings_goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  target_amount REAL NOT NULL CHECK(target_amount > 0),
  current_amount REAL NOT NULL DEFAULT 0.0 CHECK(current_amount >= 0),
  target_date TEXT,
  color TEXT NOT NULL DEFAULT '#10b981',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_savings_goals_user ON savings_goals(user_id);

CREATE TABLE IF NOT EXISTS ai_chat_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT 'Financial Inquiry',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES ai_chat_sessions(id) ON DELETE CASCADE
);
    `,
  },
  {
    name: '002_detected_expenses.sql',
    sql: `
ALTER TABLE transactions ADD COLUMN source TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE transactions ADD COLUMN payment_method TEXT NULL;
ALTER TABLE transactions ADD COLUMN external_dedupe_key TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_source ON transactions(user_id, source);
CREATE INDEX IF NOT EXISTS idx_transactions_dedupe ON transactions(user_id, external_dedupe_key);

CREATE TABLE IF NOT EXISTS detected_expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  amount REAL NULL,
  currency TEXT NOT NULL DEFAULT '₹',
  merchant TEXT NULL,
  transaction_date TEXT NULL,
  category_id INTEGER NULL,
  suggested_category_name TEXT NULL,
  payment_method TEXT NULL,
  source_app TEXT NULL,
  source_app_label TEXT NULL,
  detection_status TEXT NOT NULL DEFAULT 'pending_review',
  confidence TEXT NOT NULL DEFAULT 'low',
  dedupe_key TEXT NOT NULL,
  content_hash TEXT NULL,
  parser_id TEXT NULL,
  confirmed_transaction_id INTEGER NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY (confirmed_transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_detected_user_dedupe ON detected_expenses(user_id, dedupe_key);
CREATE INDEX IF NOT EXISTS idx_detected_user_status ON detected_expenses(user_id, detection_status);
CREATE INDEX IF NOT EXISTS idx_detected_content ON detected_expenses(user_id, content_hash);
    `,
  },
  {
    name: '003_transaction_version.sql',
    sql: `
ALTER TABLE transactions ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
CREATE INDEX IF NOT EXISTS idx_transactions_user_updated ON transactions(user_id, updated_at);
    `,
  },
  {
    name: '004_password_reset_tokens.sql',
    sql: `
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_hash ON password_reset_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens(user_id);
    `,
  },
  {
    name: '005_password_reset_token_hash.sql',
    sql: `
DROP TABLE IF EXISTS password_reset_tokens;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_hash ON password_reset_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens(user_id);
    `,
  },
  {
    name: '006_user_feedback.sql',
    sql: `
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL DEFAULT 'general',
  rating INTEGER,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_feedback_user ON feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status);
CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at);
    `,
  },
];

export async function runMigrations(): Promise<void> {
  const db = await initDatabase();

  db.run(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Candidate directories for migration files
  const candidateDirs = [
    path.resolve(__dirname, '../../../database/migrations'),
    path.resolve(__dirname, '../../database/migrations'),
    path.resolve(process.cwd(), 'database/migrations'),
  ];

  let migrationsToRun: { name: string; sql: string }[] = [];

  for (const dir of candidateDirs) {
    if (fs.existsSync(dir)) {
      const files = fs
        .readdirSync(dir)
        .filter((file) => file.endsWith('.sql'))
        .sort();
      if (files.length > 0) {
        migrationsToRun = files.map((file) => ({
          name: file,
          sql: fs.readFileSync(path.join(dir, file), 'utf-8'),
        }));
        break;
      }
    }
  }

  // Fallback to embedded migrations if no files on disk
  if (migrationsToRun.length === 0) {
    migrationsToRun = EMBEDDED_MIGRATIONS;
  }

  // Only consider real filenames; ignore any legacy NULL/garbage rows.
  const appliedRows = query<{ name: string }>(
    'SELECT name FROM schema_migrations WHERE name IS NOT NULL'
  );
  const applied = new Set(appliedRows.map((row) => row.name));

  for (const migration of migrationsToRun) {
    if (applied.has(migration.name)) {
      continue;
    }

    db.run('BEGIN');
    try {
      db.exec(migration.sql);
      db.run('INSERT INTO schema_migrations (name) VALUES (?)', [migration.name]);
      db.run('COMMIT');
      persistDatabase();
      console.log(`Executed migration: ${migration.name}`);
    } catch (err: any) {
      db.run('ROLLBACK');

      if (/duplicate column name/i.test(String(err?.message || ''))) {
        db.run('BEGIN');
        db.run('INSERT OR IGNORE INTO schema_migrations (name) VALUES (?)', [migration.name]);
        db.run('COMMIT');
        persistDatabase();
        console.warn(
          `Migration ${migration.name} encountered existing schema (duplicate column); recorded as applied.`
        );
        continue;
      }

      throw err;
    }
  }
}

if (require.main === module) {
  runMigrations().then(() => {
    console.log('Migrations completed successfully.');
  });
}

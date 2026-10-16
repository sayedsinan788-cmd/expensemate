-- ExpenseMate Migration 002
-- Automatic Expense Detection support.
--
-- Adds minimal, sanitized detection metadata to the existing transactions
-- table (so detected expenses reuse the normal transaction model) and a
-- staging table for detected expenses that are awaiting user review.
--
-- Privacy notes:
--   * No raw notification text is ever stored here.
--   * Only the minimum fields needed for review/dedup are persisted.
--
-- The migration runner (server/src/database/migrate.ts) records applied
-- migrations in `schema_migrations`, so the ALTER statements below run once.

-- 1. Extend the existing transactions table with source metadata.
--    source: 'manual' (user entered) or 'auto_detected' (confirmed detection).
ALTER TABLE transactions ADD COLUMN source TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE transactions ADD COLUMN payment_method TEXT NULL;
ALTER TABLE transactions ADD COLUMN external_dedupe_key TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_source ON transactions(user_id, source);
CREATE INDEX IF NOT EXISTS idx_transactions_dedupe ON transactions(user_id, external_dedupe_key);

-- 2. Staging table for proposed (pending review) detected expenses.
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

CREATE UNIQUE INDEX IF NOT EXISTS idx_detected_user_dedupe
  ON detected_expenses(user_id, dedupe_key);
CREATE INDEX IF NOT EXISTS idx_detected_user_status
  ON detected_expenses(user_id, detection_status);
CREATE INDEX IF NOT EXISTS idx_detected_content
  ON detected_expenses(user_id, content_hash);

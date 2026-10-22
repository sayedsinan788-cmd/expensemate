-- Migration: 004_password_reset_tokens.sql
-- Password reset tokens for the forgot-password workflow.
--
-- `token_hash` stores the SHA-256 hash of the reset token, never the raw
-- token. The raw token only exists in the emailed link, so a leaked database
-- row cannot be replayed against the API.
--
-- `expires_at` is stored as an ISO-8601 UTC string. Compare it with
-- SQLite's date functions (datetime(expires_at) < datetime('now')), never
-- with CURRENT_TIMESTAMP, because the two formats sort differently as text.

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

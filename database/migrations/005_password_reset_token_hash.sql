-- Migration: 005_password_reset_token_hash.sql
-- Rebuilds `password_reset_tokens` in its final shape (SHA-256 `token_hash`).
--
-- Databases created before 004 shipped stored the raw token in a `token`
-- column. Those rows are intentionally dropped: they cannot be replayed under
-- the hashing scheme, they are invalidated by the next reset request, and
-- they expire within an hour anyway.
--
-- On a fresh database this migration is a no-op rebuild of the empty table
-- created by 004.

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

-- ExpenseMate Migration 003
-- Optimistic concurrency for transactions.
--
-- Adds a monotonically increasing `version` to every transaction so that two
-- devices editing the same record cannot silently overwrite each other. A client
-- sends the version it last saw; the server rejects a stale write with HTTP 409
-- and returns the current record so the client can reconcile.
--
-- Existing rows start at version 1. The migration runner records this file in
-- `schema_migrations`, so the ALTER below runs exactly once.

ALTER TABLE transactions ADD COLUMN version INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_transactions_user_updated
  ON transactions(user_id, updated_at);

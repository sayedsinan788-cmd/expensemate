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
export async function runMigrations(): Promise<void> {
  const db = await initDatabase();

  db.run(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const migrationsDir = path.resolve(__dirname, '../../../database/migrations');

  if (!fs.existsSync(migrationsDir)) {
    console.warn(`Migrations directory not found at ${migrationsDir}`);
    return;
  }

  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  // Only consider real filenames; ignore any legacy NULL/garbage rows.
  const appliedRows = query<{ name: string }>(
    'SELECT name FROM schema_migrations WHERE name IS NOT NULL'
  );
  const applied = new Set(appliedRows.map((row) => row.name));

  console.log(`Found ${migrationFiles.length} migration file(s).`);

  for (const file of migrationFiles) {
    if (applied.has(file)) {
      continue;
    }

    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');

    db.run('BEGIN');
    try {
      db.exec(sql);
      db.run('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
      db.run('COMMIT');
      persistDatabase();
      console.log(`Executed migration: ${file}`);
    } catch (err: any) {
      db.run('ROLLBACK');

      // Legacy safety net: a column that already exists means the migration's
      // effect is present even though it was never recorded. Record it and
      // continue rather than crash-looping on startup.
      if (/duplicate column name/i.test(String(err?.message || ''))) {
        db.run('BEGIN');
        db.run('INSERT OR IGNORE INTO schema_migrations (name) VALUES (?)', [file]);
        db.run('COMMIT');
        persistDatabase();
        console.warn(
          `Migration ${file} encountered existing schema (duplicate column); recorded as applied.`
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

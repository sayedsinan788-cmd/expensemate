import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * Runs before each test file (see vitest.config.ts). Points the database at a
 * throwaway file so the suite never touches the real `expensemate.db`.
 */
const testDbPath = path.join(os.tmpdir(), 'expensemate.test.' + (process.env.VITEST_POOL_ID || process.pid) + '.db');
for (const suffix of ['', '-journal', '-wal', '-shm']) {
  const p = `${testDbPath}${suffix}`;
  if (fs.existsSync(p)) {
    try {
      fs.unlinkSync(p);
    } catch {
      // ignore
    }
  }
}

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = testDbPath;
process.env.JWT_SECRET = 'test_secret_key_for_unit_tests_only';

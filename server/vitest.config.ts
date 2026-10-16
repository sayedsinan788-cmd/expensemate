import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The suite shares a single SQLite file, so test files must not run in
    // parallel. setupFiles points the DB at a throwaway temp file so the real
    // database is never modified by tests.
    fileParallelism: false,
    setupFiles: ['./tests/setup.ts'],
    environment: 'node',
  },
});

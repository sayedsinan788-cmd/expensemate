import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { config } from './index';
import { getSqlWasmBinary } from './sqlWasmBinary';

let SQL: SqlJsStatic | null = null;
let dbInstance: Database | null = null;
let activeDbPath: string = '';

/**
 * Absolute path to the project root (the folder containing the root
 * `expensemate.db` and scripts like `makeadmin.js`). `__dirname` is either
 * `server/src/config` in dev or `server/dist/config` after a build, so three
 * levels up lands on the project root in both cases.
 *
 * Relative database paths are resolved against this instead of
 * `process.cwd()`, because `npm run dev --workspace=server` sets the cwd to
 * `server/` while scripts run from the root. Mixing the two made the server
 * and setup scripts silently read/write different database files.
 */
const PROJECT_ROOT = path.resolve(__dirname, '../../../');

/**
 * Applies the connection-level pragmas the app depends on.
 *
 * `Database.export()` closes and re-opens the underlying SQLite connection to
 * produce the serialised file image, and SQLite resets every connection-scoped
 * pragma to its default when a connection is re-opened. Without re-applying
 * these after each export, `PRAGMA foreign_keys` silently drops back to OFF and
 * every `ON DELETE CASCADE` in the schema stops firing.
 */
function applyConnectionPragmas(): void {
  if (!dbInstance) return;
  dbInstance.run('PRAGMA foreign_keys = ON;');
}

export async function initDatabase(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  try {
    const wasmBinary = getSqlWasmBinary();
    SQL = await initSqlJs({ wasmBinary });
  } catch (err) {
    SQL = await initSqlJs();
  }

  let dbPath = resolveWritableDbPath();
  activeDbPath = dbPath;

  try {
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
  } catch (err) {
    console.warn('Could not create database directory:', err);
  }

  if (fs.existsSync(dbPath)) {
    try {
      const fileBuffer = fs.readFileSync(dbPath);
      dbInstance = new SQL.Database(fileBuffer);
    } catch {
      dbInstance = new SQL.Database();
      persistDatabase();
    }
  } else {
    // Check if an existing database file exists in project to initialize from
    const localDbPath = path.resolve(PROJECT_ROOT, 'expensemate.db');
    const serverDbPath = path.resolve(PROJECT_ROOT, 'server/expensemate.db');
    const candidate = fs.existsSync(localDbPath)
      ? localDbPath
      : fs.existsSync(serverDbPath)
      ? serverDbPath
      : null;

    if (candidate) {
      try {
        const fileBuffer = fs.readFileSync(candidate);
        dbInstance = new SQL.Database(fileBuffer);
        persistDatabase();
      } catch {
        dbInstance = new SQL.Database();
        persistDatabase();
      }
    } else {
      dbInstance = new SQL.Database();
      persistDatabase();
    }
  }

  // Enable foreign keys
  applyConnectionPragmas();

  return dbInstance;
}

function resolveWritableDbPath(): string {
  if (
    process.env.VERCEL ||
    process.env.VERCEL_ENV ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT ||
    (process.platform !== 'win32' && fs.existsSync('/tmp'))
  ) {
    if (process.env.DATABASE_URL && path.isAbsolute(process.env.DATABASE_URL)) {
      return process.env.DATABASE_URL;
    }
    return '/tmp/expensemate.db';
  }
  const p = process.env.DATABASE_URL || config.databaseUrl || 'expensemate.db';
  return path.isAbsolute(p) ? p : path.resolve(PROJECT_ROOT, p);
}

export function persistDatabase(): void {
  if (!dbInstance || !activeDbPath) return;
  try {
    const data = dbInstance.export();
    applyConnectionPragmas();
    const buffer = Buffer.from(data);
    fs.writeFileSync(activeDbPath, buffer);

    // Keep server/expensemate.db in sync if root is active, or vice-versa
    const serverDbPath = path.resolve(PROJECT_ROOT, 'server/expensemate.db');
    if (activeDbPath !== serverDbPath && fs.existsSync(path.dirname(serverDbPath))) {
      try {
        fs.writeFileSync(serverDbPath, buffer);
      } catch {
        /* best-effort secondary sync */
      }
    }
    const rootDbPath = path.resolve(PROJECT_ROOT, 'expensemate.db');
    if (activeDbPath !== rootDbPath && fs.existsSync(path.dirname(rootDbPath))) {
      try {
        fs.writeFileSync(rootDbPath, buffer);
      } catch {
        /* best-effort secondary sync */
      }
    }
  } catch (err) {
    console.warn('Could not persist database to disk (operating in-memory):', err);
  }
}

export function getDatabase(): Database {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return dbInstance;
}

export function getActiveDbPath(): string {
  return activeDbPath;
}

export function query<T = any>(sql: string, params: any[] = []): T[] {
  const db = getDatabase();
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as T);
  }
  stmt.free();
  return results;
}

export function queryOne<T = any>(sql: string, params: any[] = []): T | null {
  const rows = query<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function execute(sql: string, params: any[] = []): { lastInsertRowId: number; changes: number } {
  const db = getDatabase();
  db.run(sql, params);

  // Retrieve last insert ID and changes
  const lastIdResult = queryOne<{ id: number }>('SELECT last_insert_rowid() AS id');
  const changesResult = queryOne<{ count: number }>('SELECT changes() AS count');

  persistDatabase();

  return {
    lastInsertRowId: lastIdResult ? lastIdResult.id : 0,
    changes: changesResult ? changesResult.count : 0,
  };
}

export function execRaw(sql: string): void {
  const db = getDatabase();
  db.exec(sql);
  persistDatabase();
}

export function closeDatabase(): void {
  if (dbInstance) {
    persistDatabase();
    dbInstance.close();
    dbInstance = null;
  }
}

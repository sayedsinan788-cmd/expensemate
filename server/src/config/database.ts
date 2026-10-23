import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { config } from './index';

let SQL: SqlJsStatic | null = null;
let dbInstance: Database | null = null;
let activeDbPath: string = '';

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
    const wasmPath = path.resolve(require.resolve('sql.js'), '../sql-wasm.wasm');
    if (fs.existsSync(wasmPath)) {
      const wasmBuffer = fs.readFileSync(wasmPath);
      const wasmBinary = new Uint8Array(wasmBuffer);
      SQL = await initSqlJs({ wasmBinary: wasmBinary.buffer as ArrayBuffer });
    } else {
      SQL = await initSqlJs();
    }
  } catch {
    SQL = await initSqlJs();
  }

  let dbPath = config.databaseUrl;
  if (!path.isAbsolute(dbPath)) {
    dbPath = path.resolve(__dirname, '../../', dbPath);
  }
  activeDbPath = dbPath;

  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    // Check if an existing database file exists in project to initialize from
    const localDbPath = path.resolve(__dirname, '../../expensemate.db');
    if (fs.existsSync(localDbPath)) {
      const fileBuffer = fs.readFileSync(localDbPath);
      dbInstance = new SQL.Database(fileBuffer);
      persistDatabase();
    } else {
      dbInstance = new SQL.Database();
      persistDatabase();
    }
  }

  // Enable foreign keys
  applyConnectionPragmas();

  return dbInstance;
}

export function persistDatabase(): void {
  if (!dbInstance || !activeDbPath) return;
  const data = dbInstance.export();
  // `export()` re-opens the connection, so pragmas must be re-applied.
  applyConnectionPragmas();
  const buffer = Buffer.from(data);
  fs.writeFileSync(activeDbPath, buffer);
}

export function getDatabase(): Database {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return dbInstance;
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

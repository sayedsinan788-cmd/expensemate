import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { config } from './index';

let SQL: SqlJsStatic | null = null;
let dbInstance: Database | null = null;
let activeDbPath: string = '';

export async function initDatabase(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  SQL = await initSqlJs();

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
    dbInstance = new SQL.Database();
    persistDatabase();
  }

  // Enable foreign keys
  dbInstance.run('PRAGMA foreign_keys = ON;');

  return dbInstance;
}

export function persistDatabase(): void {
  if (!dbInstance || !activeDbPath) return;
  const data = dbInstance.export();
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

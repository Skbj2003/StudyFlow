import initSqlJs, { type Database as SqlJsDatabase, type SqlValue } from 'sql.js';
import {
  loadBytesFromIndexedDb,
  saveBytesToIndexedDb,
} from '@/services/database/indexedDbStorage';
import { SQL_MIGRATIONS } from '@/services/database/migrations';

export interface SqlExecutor {
  readonly driverName: 'tauri-sqlite' | 'wasm-sqlite';
  execute(sql: string, params?: unknown[]): Promise<void>;
  select<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  transaction<T>(fn: (tx: SqlExecutor) => Promise<T>): Promise<T>;
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

function normalizeSqlParams(params?: unknown[]): SqlValue[] {
  if (!params) return [];
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    return p as SqlValue;
  });
}

function convertPlaceholdersForSqlJs(sql: string): string {
  // @tauri-apps/plugin-sql supports $1, $2 or ? placeholders; sql.js uses ? or $1 when bound appropriately.
  // Replacing positional $1, $2... in ascending order with ? ensures uniform array binding across both engines.
  return sql.replace(/\$(\d+)/g, '?');
}

async function applyMigrations(executor: SqlExecutor): Promise<void> {
  await executor.execute('PRAGMA foreign_keys = ON;');
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS _studyflow_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      description TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = await executor.select<{ version: number }>(
    'SELECT version FROM _studyflow_migrations ORDER BY version ASC;'
  );
  const appliedSet = new Set(appliedRows.map((r) => Number(r.version)));

  // Check if Tauri sql plugin already ran v1/v2 before _studyflow_migrations existed
  const existingTables = await executor.select<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='subjects';"
  );
  const hasSubjects = existingTables.length > 0;

  let hasExamPrepColumn = false;
  if (hasSubjects) {
    const examCols = await executor.select<{ name: string }>('PRAGMA table_info(examinations);');
    hasExamPrepColumn = examCols.some((c) => c.name === 'preparation_percent');
  }

  for (const migration of SQL_MIGRATIONS) {
    if (appliedSet.has(migration.version)) continue;

    const alreadyAppliedByTauri =
      (migration.version === 1 && hasSubjects) ||
      (migration.version === 2 && hasExamPrepColumn);

    if (!alreadyAppliedByTauri) {
      for (const stmt of migration.statements) {
        await executor.execute(stmt);
      }
    }

    await executor.execute(
      'INSERT OR IGNORE INTO _studyflow_migrations (version, description, applied_at) VALUES ($1, $2, $3);',
      [migration.version, migration.description, new Date().toISOString()]
    );
  }
}

class WasmSqlJsExecutor implements SqlExecutor {
  public readonly driverName = 'wasm-sqlite' as const;
  private db: SqlJsDatabase;
  private persistFn: ((bytes: Uint8Array) => Promise<void>) | null;
  private txDepth = 0;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(
    db: SqlJsDatabase,
    persistFn: ((bytes: Uint8Array) => Promise<void>) | null
  ) {
    this.db = db;
    this.persistFn = persistFn;
  }

  private async flushIfNeeded(): Promise<void> {
    if (!this.persistFn || this.txDepth > 0) return;
    const bytes = this.db.export();
    await this.persistFn(bytes);
  }

  async execute(sql: string, params?: unknown[]): Promise<void> {
    const normalizedSql = convertPlaceholdersForSqlJs(sql);
    const bound = normalizeSqlParams(params);
    this.db.run(normalizedSql, bound);
    await this.flushIfNeeded();
  }

  async select<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> {
    const normalizedSql = convertPlaceholdersForSqlJs(sql);
    const bound = normalizeSqlParams(params);
    const stmt = this.db.prepare(normalizedSql);
    try {
      stmt.bind(bound);
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  async transaction<T>(fn: (tx: SqlExecutor) => Promise<T>): Promise<T> {
    const runTx = async (): Promise<T> => {
      const isOuter = this.txDepth === 0;
      this.txDepth += 1;
      if (isOuter) {
        this.db.run('BEGIN TRANSACTION;');
      }
      try {
        const result = await fn(this);
        this.txDepth -= 1;
        if (isOuter) {
          this.db.run('COMMIT;');
          await this.flushIfNeeded();
        }
        return result;
      } catch (err) {
        this.txDepth -= 1;
        if (isOuter) {
          try {
            this.db.run('ROLLBACK;');
          } catch {
            // ignore rollback error if transaction already aborted
          }
        }
        throw err;
      }
    };

    const next = this.writeChain.then(runTx, runTx);
    this.writeChain = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }
}

class TauriSqlExecutor implements SqlExecutor {
  public readonly driverName = 'tauri-sqlite' as const;
  private db: {
    execute(query: string, bindValues?: unknown[]): Promise<unknown>;
    select<T>(query: string, bindValues?: unknown[]): Promise<T>;
  };
  private txDepth = 0;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(db: {
    execute(query: string, bindValues?: unknown[]): Promise<unknown>;
    select<T>(query: string, bindValues?: unknown[]): Promise<T>;
  }) {
    this.db = db;
  }

  async execute(sql: string, params?: unknown[]): Promise<void> {
    await this.db.execute(sql, params ?? []);
  }

  async select<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> {
    return this.db.select<T[]>(sql, params ?? []);
  }

  async transaction<T>(fn: (tx: SqlExecutor) => Promise<T>): Promise<T> {
    const runTx = async (): Promise<T> => {
      const isOuter = this.txDepth === 0;
      this.txDepth += 1;
      if (isOuter) {
        await this.db.execute('BEGIN TRANSACTION;');
      }
      try {
        const result = await fn(this);
        this.txDepth -= 1;
        if (isOuter) {
          await this.db.execute('COMMIT;');
        }
        return result;
      } catch (err) {
        this.txDepth -= 1;
        if (isOuter) {
          try {
            await this.db.execute('ROLLBACK;');
          } catch {
            // ignore
          }
        }
        throw err;
      }
    };

    const next = this.writeChain.then(runTx, runTx);
    this.writeChain = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }
}

let singletonPromise: Promise<SqlExecutor> | null = null;

async function resolveWasmLocateFile(): Promise<((file: string) => string) | undefined> {
  if (typeof window === 'undefined') {
    // Node.js test environment resolves sql-wasm.wasm automatically from node_modules/sql.js/dist/
    return undefined;
  }
  const wasmUrlMod = await import('sql.js/dist/sql-wasm.wasm?url');
  return () => wasmUrlMod.default;
}

export async function createInMemorySqliteClient(): Promise<SqlExecutor> {
  const locateFile = await resolveWasmLocateFile();
  const SQL = await initSqlJs(locateFile ? { locateFile } : undefined);
  const db = new SQL.Database();
  const executor = new WasmSqlJsExecutor(db, null);
  await applyMigrations(executor);
  return executor;
}

export async function getSqliteClient(): Promise<SqlExecutor> {
  if (!singletonPromise) {
    singletonPromise = (async () => {
      if (isTauriRuntime()) {
        const { default: Database } = await import('@tauri-apps/plugin-sql');
        const db = await Database.load('sqlite:studyflow.db');
        const executor = new TauriSqlExecutor(db);
        await applyMigrations(executor);
        return executor;
      }

      const locateFile = await resolveWasmLocateFile();
      const SQL = await initSqlJs(locateFile ? { locateFile } : undefined);
      const savedBytes = await loadBytesFromIndexedDb();
      const db = savedBytes ? new SQL.Database(savedBytes) : new SQL.Database();
      const executor = new WasmSqlJsExecutor(db, saveBytesToIndexedDb);
      await applyMigrations(executor);
      return executor;
    })();
  }
  return singletonPromise;
}

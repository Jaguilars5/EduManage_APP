import { Platform } from "react-native";
import { MIGRATIONS } from "./migrations";
import { DB_NAME, DB_RETRY_MAX_ATTEMPTS, DB_RETRY_DELAY_BASE } from "../../constants/index";

const isNative = Platform.OS === "ios" || Platform.OS === "android";

const LOCKED_ERROR_RE =
  /database is locked|SQLITE_BUSY|SQLITE_LOCKED|finalizeAsync/i;

export interface AppDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(
    source: string,
    ...params: any[]
  ): Promise<{ lastInsertRowId: number; changes: number }>;
  getFirstAsync<T>(source: string, ...params: any[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: any[]): Promise<T[]>;
}

type NativeSqliteDb = {
  execAsync(source: string): Promise<void>;
  runAsync(
    source: string,
    ...params: any[]
  ): Promise<{ lastInsertRowId: number; changes: number }>;
  getFirstAsync<T>(source: string, ...params: any[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: any[]): Promise<T[]>;
  closeAsync?: () => Promise<void>;
};

let db: AppDatabase | null = null;
let nativeDb: NativeSqliteDb | null = null;
let initPromise: Promise<void> | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createMockDb(): AppDatabase {
  return {
    execAsync: async () => {},
    runAsync: async () => ({ lastInsertRowId: 0, changes: 0 }),
    getFirstAsync: async () => null,
    getAllAsync: async () => [],
  } as AppDatabase;
}

async function runWithRetry<T>(
  op: () => Promise<T>,
  attempt = 0,
  maxAttempts = DB_RETRY_MAX_ATTEMPTS,
): Promise<T> {
  try {
    return await op();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (attempt < maxAttempts && LOCKED_ERROR_RE.test(message)) {
      await sleep(DB_RETRY_DELAY_BASE * (attempt + 1));
      return runWithRetry(op, attempt + 1, maxAttempts);
    }
    throw error;
  }
}

const createSerializedDb = (real: NativeSqliteDb): AppDatabase => {
  let chain: Promise<unknown> = Promise.resolve();

  function enqueue<T>(op: () => Promise<T>): Promise<T> {
    chain = chain.then(
      () => undefined,
      () => undefined,
    );
    const result = chain.then(() => runWithRetry(op));
    chain = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  return {
    execAsync: (source) => enqueue(() => real.execAsync(source)),
    runAsync: (source, ...params) =>
      enqueue(() => real.runAsync(source, ...params)),
    getFirstAsync: (source, ...params) =>
      enqueue(() => real.getFirstAsync(source, ...params)),
    getAllAsync: (source, ...params) =>
      enqueue(() => real.getAllAsync(source, ...params)),
  };
};

async function closeNativeDatabase(): Promise<void> {
  if (!nativeDb?.closeAsync) return;
  try {
    await nativeDb.closeAsync();
  } catch (err) {
    console.warn("Error closing previous database connection:", err);
  } finally {
    nativeDb = null;
  }
}

async function openNativeDatabase(): Promise<NativeSqliteDb> {
  await closeNativeDatabase();
  const SQLite: typeof import("expo-sqlite") = require("expo-sqlite");
  const realDb = await runWithRetry<NativeSqliteDb>(
    () => SQLite.openDatabaseAsync(DB_NAME) as Promise<NativeSqliteDb>,
    0,
    12,
  );
  nativeDb = realDb;
  return realDb;
}

async function configureDatabase(realDb: NativeSqliteDb): Promise<void> {
  await runWithRetry(() => realDb.execAsync("PRAGMA busy_timeout = 10000"), 0, 12);
  await runWithRetry(() => realDb.execAsync("PRAGMA journal_mode = WAL"), 0, 12);
  await runWithRetry(
    () => realDb.execAsync("PRAGMA synchronous = NORMAL"),
    0,
    12,
  );
}

export async function resetDatabase(): Promise<void> {
  if (!db && !nativeDb) return;

  const SQLite: typeof import("expo-sqlite") = require("expo-sqlite");

  const hadNativeDb = nativeDb != null;
  await closeNativeDatabase();

  db = null;
  initPromise = null;

  if (hadNativeDb && typeof SQLite.deleteDatabaseAsync === "function") {
    await runWithRetry(
      () => SQLite.deleteDatabaseAsync(DB_NAME) as Promise<void>,
      0,
      12,
    );
  }

  await initDatabase();
}

export function isDbReady(): boolean {
  return db !== null;
}

export const initDatabase = async (): Promise<void> => {
  if (db) return;

  if (!initPromise) {
    initPromise = (async () => {
      if (!isNative) {
        db = createMockDb();
        return;
      }

      const realDb = await openNativeDatabase();
      await configureDatabase(realDb);
      db = createSerializedDb(realDb);
      await runMigrations();
    })().catch(async (error) => {
      initPromise = null;
      db = null;
      await closeNativeDatabase();
      throw error;
    });
  }

  return initPromise;
};

export function getDb(): AppDatabase {
  if (!db) {
    if (!isNative) {
      throw new Error(
        "SQLite no está disponible en web. Usa un dispositivo o emulador nativo.",
      );
    }
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return db;
}

const runMigrations = async (): Promise<void> => {
  const localDb = getDb();

  await localDb.execAsync(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY
    )`,
  );

  const currentVersion = await localDb.getFirstAsync<{ version: number }>(
    "SELECT COALESCE(MAX(version), 0) as version FROM schema_migrations",
  );

  for (const migration of MIGRATIONS) {
    if (migration.version > (currentVersion?.version ?? 0)) {
      const stmts = migration.statements.map((s) => s.trim()).filter(Boolean);
      stmts.push(
        `INSERT INTO schema_migrations (version) VALUES (${migration.version})`,
      );
      await localDb.execAsync(`BEGIN; ${stmts.join(";")}; COMMIT;`);
    }
  }
};

import { Platform } from "react-native";
import { MIGRATIONS } from "./migrations";

const isNative = Platform.OS === "ios" || Platform.OS === "android";

export interface AppDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(
    source: string,
    ...params: any[]
  ): Promise<{ lastInsertRowId: number; changes: number }>;
  getFirstAsync<T>(source: string, ...params: any[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: any[]): Promise<T[]>;
}

let db: AppDatabase | null = null;

function createMockDb(): AppDatabase {
  return {
    execAsync: async () => {},
    runAsync: async () => ({ lastInsertRowId: 0, changes: 0 }),
    getFirstAsync: async () => null,
    getAllAsync: async () => [],
  } as AppDatabase;
}

const createSerializedDb = (real: AppDatabase): AppDatabase => {
  let chain: Promise<unknown> = Promise.resolve();

  function enqueue<T>(op: () => Promise<T>): Promise<T> {
    const result = chain.then(op, op);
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

export const initDatabase = async (): Promise<void> => {
  if (!isNative) {
    db = createMockDb();
    return;
  }
  const SQLite = require("expo-sqlite");
  const realDb = await SQLite.openDatabaseAsync("docente.db", {
    useNewConnection: true,
  });
  db = createSerializedDb(realDb);
  await runMigrations();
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
      for (const statement of migration.statements) {
        await localDb.execAsync(statement);
      }
      await localDb.runAsync(
        "INSERT INTO schema_migrations (version) VALUES (?)",
        migration.version,
      );
    }
  }
};

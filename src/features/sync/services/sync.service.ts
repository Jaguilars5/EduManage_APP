import apiClient from "../../../shared/services/api.client";
import { getDb } from "../../../shared/database/database";
import { queueService } from "./queue.service";
import { getHandler } from "../utils/handlerRegistry";
import { sq } from "../../../shared/utils/sql";
import { attendanceReplicateService } from "../../attendance/services/attendanceReplicate.service";
import { conductReplicateService } from "../../behavior/services/conductReplicate.service";
import { gradingReplicateService } from "../../grading/services/gradingReplicate.service";
import { generateUUID } from "../../../shared/utils/crypto";
import type {
  SyncPushResponse,
  SyncPullResponse,
} from "../../../shared/types/sync.types";
import type { ResponseApi } from "../../../shared/types/api.types";
import { useSessionStore } from "../../../shared/store/session.store";

const META_LAST_PULL = "last_pull_timestamp";
const META_LAST_SYNC = "last_sync_at";
const PUSH_RETRY_ATTEMPTS = 3;
const PUSH_RETRY_DELAY_MS = 1500;

const REPLICATE_PULL_SOURCES = new Set(["conduct_incident", "student_note"]);

let lastPullTimestamp: string | null = null;
let activeFullSync: Promise<{ success: boolean; error?: string }> | null = null;

function captureDb(statements: string[]) {
  return {
    runAsync: (sql: string, ...params: unknown[]) => {
      let idx = 0;
      const formatted = sql.replace(/\?/g, () => params.length > idx ? sq(params[idx++]) : "NULL");
      statements.push(formatted.endsWith(";") ? formatted : `${formatted};`);
      return Promise.resolve({} as any);
    },
    getFirstAsync: () => Promise.resolve(null),
    getAllAsync: () => Promise.resolve([]),
  };
}

async function execStatements(statements: string[]): Promise<void> {
  if (statements.length === 0) return;
  const db = getDb();
  for (const sql of statements) {
    const trimmed = sql.trim();
    if (!trimmed) continue;
    await db.execAsync(trimmed.endsWith(";") ? trimmed : `${trimmed};`);
  }
}

async function loadLastPullTimestamp(): Promise<string | null> {
  const db = getDb();
  try {
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM sync_meta WHERE key = ?",
      META_LAST_PULL,
    );
    return row?.value ?? null;
  } catch (err) {
    console.warn("Failed to load last pull timestamp from DB:", err);
    return null;
  }
}

async function saveLastPullTimestamp(ts: string): Promise<void> {
  const db = getDb();
  try {
    await db.runAsync(
      "INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)",
      META_LAST_PULL,
      ts,
    );
    lastPullTimestamp = ts;
  } catch (err) {
    console.warn("Failed to persist last pull timestamp:", err);
  }
}

async function shouldSkipPullUpsert(
  dbTable: string,
  recordUuid: string,
  payload: Record<string, unknown>,
): Promise<boolean> {
  const db = getDb();
  try {
    const local = await db.getFirstAsync<{
      sync_status: string;
      sync_version: number;
    }>(
      `SELECT sync_status, sync_version FROM ${dbTable} WHERE uuid = ?`,
      recordUuid,
    );

    if (!local) return false;
    if (local.sync_status === "pending") return true;

    const incoming = Number(payload.sync_version) || 0;
    return incoming < local.sync_version;
  } catch (err) {
    console.warn("Error checking pull upsert skip for", dbTable, err);
    return false;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function syncError(phase: string, error: unknown): void {
  const detail =
    error instanceof Error ? error.message : String(error ?? "desconocido");
  console.warn(`[sync] ${phase}: ${detail}`);
}

function markQueueAndRecordSynced(
  batch: string[],
  item: { id?: number; source_table: string },
  recordUuid: string,
): void {
  if (item.id === undefined) return;
  batch.push(
    `UPDATE sync_queue SET status = 'synced', attempts = 0 WHERE id = ${sq(item.id)};`,
  );
  const handler = getHandler(item.source_table);
  if (!handler?.dbTable) return;
  batch.push(
    `UPDATE ${handler.dbTable} SET sync_status = 'synced', updated_at = datetime('now') WHERE uuid = ${sq(recordUuid)};`,
  );
}

async function reconcilePendingAttendance(): Promise<void> {
  const db = getDb();
  try {
    const rows = await db.getAllAsync<{
      uuid: string;
      id: number | null;
      enrollment_id: number;
      teacher_subject_section_id: number;
      academic_period_id: number;
      attendance_status_id: number;
      absence_type_id: number | null;
      attendance_date: string;
      observation: string;
      sync_version: number;
      class_schedule_id: number | null;
    }>(
      `SELECT a.uuid, a.id, a.enrollment_id, a.teacher_subject_section_id,
              a.academic_period_id, a.attendance_status_id, a.absence_type_id,
              a.attendance_date, COALESCE(a.observation, '') as observation,
              a.sync_version, a.class_schedule_id
       FROM attendance a
       WHERE a.sync_status = 'pending'
         AND NOT EXISTS (
           SELECT 1 FROM sync_queue q
           WHERE q.record_uuid = a.uuid
             AND q.status IN ('pending', 'processing', 'error')
         )`,
    );

    for (const row of rows) {
      const operation = row.id ? "UPDATE" : "CREATE";
      const payload: Record<string, unknown> = {
        enrollment_id: row.enrollment_id,
        teacher_subject_section_id: row.teacher_subject_section_id,
        academic_period_id: row.academic_period_id,
        attendance_date: row.attendance_date,
        attendance_status_id: row.attendance_status_id,
        absence_type_id: row.absence_type_id,
        observation: row.observation,
        sync_version: row.sync_version,
      };
      if (row.class_schedule_id != null) {
        payload.class_schedule_id = row.class_schedule_id;
      }
      await queueService.enqueue("attendance", operation, row.uuid, payload);
    }
  } catch (err) {
    console.error("Error collecting pending attendance records:", err);
  }
}

async function reconcileSyncedQueueItems(): Promise<void> {
  const db = getDb();
  try {
    const rows = await db.getAllAsync<{
      id: number;
      source_table: string;
      record_uuid: string;
    }>(
      `SELECT id, source_table, record_uuid
       FROM sync_queue
       WHERE status = 'pending'`,
    );

    const batch: string[] = [];
    for (const row of rows) {
      const handler = getHandler(row.source_table);
      if (!handler?.dbTable) continue;

      const local = await db.getFirstAsync<{ sync_status: string }>(
        `SELECT sync_status FROM ${handler.dbTable} WHERE uuid = ?`,
        row.record_uuid,
      );

      if (local && local.sync_status !== "pending") {
        batch.push(
          `UPDATE sync_queue SET status = 'synced', attempts = 0 WHERE id = ${sq(row.id)};`,
        );
      }
    }

    await execStatements(batch);
  } catch (err) {
    syncError("reconciliacion de cola local", err);
  }
}

async function countAllPendingLocal(): Promise<number> {
  const db = getDb();
  const queueCount = await queueService.countPending();
  const attendance = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM attendance WHERE sync_status = 'pending'",
  );
  const conduct = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM conduct_incidents WHERE sync_status = 'pending'",
  );
  const grading = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM student_notes WHERE sync_status = 'pending'",
  );

  return (
    queueCount +
    (attendance?.count ?? 0) +
    (conduct?.count ?? 0) +
    (grading?.count ?? 0)
  );
}

async function pushDirtyUntilStable(
  countDirty: () => Promise<number>,
  pushDirty: () => Promise<unknown>,
): Promise<void> {
  for (let attempt = 0; attempt < PUSH_RETRY_ATTEMPTS; attempt++) {
    const before = await countDirty();
    if (before === 0) return;

    await pushDirty();
    await reconcileSyncedQueueItems();

    const after = await countDirty();
    if (after === 0 || after >= before) return;
  }
}

export const syncService = {
  async saveSyncTimestamp(): Promise<void> {
    const db = getDb();
    try {
      await db.runAsync(
        "INSERT OR REPLACE INTO sync_meta (key, value) VALUES (?, ?)",
        META_LAST_SYNC,
        new Date().toISOString(),
      );
    } catch (err) {
      console.warn("Failed to save sync timestamp:", err);
    }
  },

  async getSyncTimestamp(): Promise<string | null> {
    const db = getDb();
    try {
      const row = await db.getFirstAsync<{ value: string }>(
        "SELECT value FROM sync_meta WHERE key = ?",
        META_LAST_SYNC,
      );
      return row?.value ?? null;
    } catch (err) {
      console.warn("Failed to load sync timestamp:", err);
      return null;
    }
  },

  async pushChanges(): Promise<{ success: boolean; error?: string }> {
    await reconcilePendingAttendance();
    await reconcileSyncedQueueItems();

    const pending = await queueService.getPending();
    if (pending.length === 0) return { success: true };

    const batchId = generateUUID();
    const operations: { source_table: string; operation: string; record_uuid: string; payload: Record<string, unknown> }[] = [];
    for (const item of pending) {
      try {
        operations.push({
          source_table: item.source_table,
          operation: item.operation,
          record_uuid: item.record_uuid,
          payload: JSON.parse(item.payload),
        });
      } catch {
        syncError("payload inválido en queue", item.payload);
      }
    }
    if (operations.length === 0) return { success: true };

    let results: SyncPushResponse["results"];
    try {
      const response = await apiClient.post<ResponseApi<SyncPushResponse>>(
        "/api/integration/sync/push/",
        { client_batch_id: batchId, operations },
      );
      results = response.data?.data?.results ?? [];
    } catch (error) {
      syncError("push de cola falló (red o servidor)", error);
      return { success: false, error: "Error de conexión al sincronizar" };
    }

    if (results.length < pending.length) {
      return {
        success: false,
        error: "El servidor no confirmo todos los cambios pendientes",
      };
    }

    const pendingMap = new Map(pending.map((p) => [p.record_uuid, p]));
    const batch: string[] = [];
    let hasError = false;

    for (const result of results) {
      const item = pendingMap.get(result.record_uuid);
      if (!item || item.id === undefined) continue;

      const payload = JSON.parse(item.payload) as Record<string, unknown>;
      const sentVersion = Number(payload.sync_version) || 0;
      const serverVersion = Number(result.server_version) || 0;

      if (result.status === "SYNCED") {
        if (serverVersion > 0 && serverVersion < sentVersion) {
          hasError = true;
          continue;
        }
        markQueueAndRecordSynced(batch, item, result.record_uuid);
      } else if (result.status === "DEDUP") {
        if (serverVersion >= sentVersion) {
          markQueueAndRecordSynced(batch, item, result.record_uuid);
        }
      } else if (result.status === "QUEUED") {
        continue;
      } else {
        hasError = true;
        batch.push(
          `UPDATE sync_queue SET status = 'error', last_error = ${sq(result.message || result.error || "Sync rechazado")}, attempts = attempts + 1 WHERE id = ${sq(item.id)};`,
        );
      }
    }

    if (batch.length > 0) {
      try {
        await execStatements(batch);
      } catch (error) {
        syncError(
          "push aceptado por servidor pero falló guardar estado local (SQLite)",
          error,
        );
        hasError = true;
      }
    }
    await reconcileSyncedQueueItems();
    return { success: !hasError };
  },

  async pullReplicateChanges(since: string): Promise<void> {
    const periodId = useSessionStore.getState().currentPeriod?.id;
    await conductReplicateService.pullChanges(since, periodId);
    await gradingReplicateService.pullChanges(since);
  },

  async pullChanges(sourceTable?: string): Promise<void> {
    if (!lastPullTimestamp) {
      lastPullTimestamp = await loadLastPullTimestamp();
    }

    if (!lastPullTimestamp) {
      await saveLastPullTimestamp(new Date().toISOString());
      return;
    }

    try {
      await this.pullReplicateChanges(lastPullTimestamp);
    } catch (error) {
      syncError("pull replicado (conducta/notas)", error);
    }

    const params = new URLSearchParams();
    params.append("since", lastPullTimestamp);
    if (sourceTable) {
      params.append("source_table", sourceTable);
    }

    try {
      const response = await apiClient.get<ResponseApi<SyncPullResponse>>(
        `/api/integration/sync/pull/?${params.toString()}`,
      );

      const results = response.data?.data?.results ?? [];
      if (results.length === 0) {
        await saveLastPullTimestamp(new Date().toISOString());
        return;
      }

      const statements: string[] = [];
      const capture = captureDb(statements);

      for (const item of results) {
        if (!sourceTable && REPLICATE_PULL_SOURCES.has(item.source_table)) {
          continue;
        }

        const handler = getHandler(item.source_table);
        if (!handler) continue;

        if (item.operation === "DELETE") {
          const skip = await shouldSkipPullUpsert(
            handler.dbTable,
            item.record_uuid,
            item.payload ?? {},
          );
          if (skip) continue;

          statements.push(
            `DELETE FROM ${handler.dbTable} WHERE uuid = ${sq(item.record_uuid)};`,
          );
        } else {
          const skip = await shouldSkipPullUpsert(
            handler.dbTable,
            item.record_uuid,
            item.payload ?? {},
          );
          if (skip) continue;

          await handler.handleUpsert(
            capture,
            item.record_uuid,
            item.payload ?? {},
          );
        }
      }

      if (statements.length > 0) {
        await execStatements(statements);
      }

      await saveLastPullTimestamp(new Date().toISOString());
    } catch (error) {
      syncError("pull de cola (descarga del servidor)", error);
    }
  },

  async cleanupStaleLocalData(): Promise<void> {
    const db = getDb();
    const staleItems = await queueService.getStalePending(3);
    if (staleItems.length === 0) return;

    const batch: string[] = [];
    for (const item of staleItems) {
      const handler = getHandler(item.source_table);
      const dbTable = handler?.dbTable;
      if (!dbTable) continue;

      batch.push(
        `DELETE FROM ${dbTable} WHERE sync_status = 'pending' AND uuid = ${sq(item.record_uuid)};`,
      );
      batch.push(`DELETE FROM sync_queue WHERE id = ${sq(item.id)};`);
    }

    if (batch.length > 0) {
      try {
        await execStatements(batch);
      } catch (err) {
        console.error("Error executing stale data cleanup batch:", err);
      }
    }
  },

  async fullSync(): Promise<{ success: boolean; error?: string }> {
    if (activeFullSync) return activeFullSync;

    activeFullSync = (async () => {
      try {
        await pushDirtyUntilStable(
          () => attendanceReplicateService.countDirty(),
          () => attendanceReplicateService.pushDirtyDocuments(),
        );
        await pushDirtyUntilStable(
          () => conductReplicateService.countDirty(),
          () => conductReplicateService.pushDirtyDocuments(),
        );
        await pushDirtyUntilStable(
          () => gradingReplicateService.countDirty(),
          () => gradingReplicateService.pushDirtyDocuments(),
        );
        await reconcileSyncedQueueItems();

      const firstPush = await this.pushChanges();
      if (!firstPush.success) {
        return { success: false, error: firstPush.error || "Error en push inicial" };
      }

      for (let attempt = 0; attempt < PUSH_RETRY_ATTEMPTS; attempt++) {
        const pending = await queueService.countPending();
        if (pending === 0) break;
        await sleep(PUSH_RETRY_DELAY_MS);
        const retry = await this.pushChanges();
        if (!retry.success) {
          return { success: false, error: retry.error || "Error en reintento de push" };
        }
      }

      await this.pullChanges();
      await reconcileSyncedQueueItems();

      const remaining = await countAllPendingLocal();
      if (remaining > 0) {
        return {
          success: false,
          error: `Quedaron ${remaining} cambios pendientes por sincronizar`,
        };
      }

      await this.saveSyncTimestamp();
      return { success: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error desconocido durante sincronización";
      syncError("fullSync", error);
      return { success: false, error: msg };
    } finally {
      activeFullSync = null;
    }

    })();

    return activeFullSync;
  },
};

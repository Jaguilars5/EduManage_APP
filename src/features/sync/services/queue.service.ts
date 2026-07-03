import { getDb } from "../../../shared/database/database";
import { SYNC_BATCH_SIZE } from "../../../constants/index";
import { SyncOperation, SyncQueueItem } from "../../../shared/types/sync.types";
import { createHash } from "../../../shared/utils/crypto";

export const queueService = {
  async enqueue(
    sourceTable: string,
    operation: SyncOperation,
    recordUuid: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const db = getDb();

    const changeVersion =
      payload?.sync_version != null
        ? String(payload.sync_version)
        : Date.now().toString();
    const idempotencyKey = createHash(
      `${sourceTable}:${recordUuid}:${operation}:${changeVersion}`,
    );

    const existing = await db.getFirstAsync<{ id: number; status: string }>(
      "SELECT id, status FROM sync_queue WHERE idempotency_key = ?",
      idempotencyKey,
    );

    if (existing?.status === "synced") return;
    if (existing?.status === "error") return;

    await db.runAsync(
      `INSERT OR REPLACE INTO sync_queue 
        (idempotency_key, source_table, operation, record_uuid, payload, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      idempotencyKey,
      sourceTable,
      operation,
      recordUuid,
      JSON.stringify(payload),
    );
  },

  async getPending(): Promise<SyncQueueItem[]> {
    const db = getDb();
    const rows = await db.getAllAsync<SyncQueueItem>(
      `SELECT * FROM sync_queue WHERE status = 'pending' ORDER BY created_at ASC LIMIT ${SYNC_BATCH_SIZE}`,
    );
    return rows;
  },

  async markSynced(id: number): Promise<void> {
    const db = getDb();
    await db.runAsync(
      "UPDATE sync_queue SET status = 'synced', attempts = 0 WHERE id = ?",
      id,
    );
  },

  async markAttempted(id: number): Promise<void> {
    const db = getDb();
    await db.runAsync(
      `UPDATE sync_queue SET attempts = attempts + 1, updated_at = datetime('now') WHERE id = ?`,
      id,
    );
  },

  async markSyncedByRecordUuid(
    sourceTable: string,
    recordUuid: string,
  ): Promise<void> {
    const db = getDb();
    await db.runAsync(
      "UPDATE sync_queue SET status = 'synced', attempts = 0 WHERE source_table = ? AND record_uuid = ?",
      sourceTable,
      recordUuid,
    );
  },

  async getStalePending(maxAttempts = 3): Promise<SyncQueueItem[]> {
    const db = getDb();
    return await db.getAllAsync<SyncQueueItem>(
      "SELECT * FROM sync_queue WHERE status = 'pending' AND attempts >= ? ORDER BY created_at ASC",
      maxAttempts,
    );
  },

  async markError(id: number, error: string): Promise<void> {
    const db = getDb();
    await db.runAsync(
      "UPDATE sync_queue SET status = 'error', last_error = ?, attempts = attempts + 1 WHERE id = ?",
      error,
      id,
    );
  },

  async resetErrors(): Promise<void> {
    const db = getDb();
    await db.runAsync(
      "UPDATE sync_queue SET status = 'pending' WHERE status = 'error'",
    );
  },

  async countPending(): Promise<number> {
    const db = getDb();
    const result = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM sync_queue WHERE status = 'pending'",
    );
    return result?.count ?? 0;
  },

  async getPendingRecordUuids(): Promise<Set<string>> {
    const db = getDb();
    const rows = await db.getAllAsync<{ record_uuid: string }>(
      "SELECT record_uuid FROM sync_queue WHERE status = 'pending'",
    );
    return new Set(rows.map((r) => r.record_uuid));
  },
};

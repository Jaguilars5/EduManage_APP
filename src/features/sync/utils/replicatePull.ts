import { getDb } from "../../../shared/database/database";
import { getHandler } from "./handlerRegistry";

export const shouldSkipReplicatePull = async (
  dbTable: string,
  recordUuid: string,
  syncVersion: number,
): Promise<boolean> => {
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
    return syncVersion < local.sync_version;
  } catch (err) {
    console.error("Error checking replicate pull skip for", recordUuid, err);
    return false;
  }
};

export const applyReplicateDocument = async (
  sourceTable: string,
  doc: Record<string, unknown>,
): Promise<boolean> => {
  const handler = getHandler(sourceTable);
  if (!handler || doc.uuid == null) return false;

  const uuid = String(doc.uuid);
  const syncVersion = Number(doc.sync_version) || 0;
  const skip = await shouldSkipReplicatePull(
    handler.dbTable,
    uuid,
    syncVersion,
  );
  if (skip) return false;

  const db = getDb();
  await handler.handleUpsert(db, uuid, doc);
  return true;
};

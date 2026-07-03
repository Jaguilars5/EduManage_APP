import apiClient from "../../../shared/services/api.client";
import { getDb } from "../../../shared/database/database";
import { SYNC_BATCH_SIZE } from "../../../constants/index";
import type { ResponseApi } from "../../../shared/types/api.types";
import { applyReplicateDocument } from "../../sync/utils/replicatePull";

type ReplicatePushResult = {
  uuid: string;
  status: "APPLIED" | "CONFLICT" | "REJECTED";
  rev?: number;
  message?: string;
  document?: {
    id: number;
    uuid: string;
    sync_version: number;
    enrollment: number;
    incident_type: number;
    severity: number;
    academic_period: number;
    incident_date: string;
    description: string;
    actions_taken: string;
    family_notified: boolean;
  };
};

type ReplicatePushResponse = {
  results: ReplicatePushResult[];
  applied: number;
  conflicts: number;
};

type DirtyConductRow = {
  uuid: string;
  id: number | null;
  enrollment_id: number;
  incident_type_id: number;
  severity_id: number;
  academic_period_id: number;
  incident_date: string;
  description: string;
  actions_taken: string;
  family_notified: number;
  sync_version: number;
};

async function applyServerDocument(result: ReplicatePushResult): Promise<void> {
  if (!result.document) return;
  const doc = result.document;
  const db = getDb();
  await db.runAsync(
    `UPDATE conduct_incidents SET
      id = ?, enrollment_id = ?, incident_type_id = ?, severity_id = ?,
      academic_period_id = ?, incident_date = ?, description = ?,
      actions_taken = ?, family_notified = ?,
      sync_version = ?, sync_status = 'synced', updated_at = datetime('now')
     WHERE uuid = ?`,
    doc.id,
    doc.enrollment,
    doc.incident_type,
    doc.severity,
    doc.academic_period,
    doc.incident_date,
    doc.description ?? "",
    doc.actions_taken ?? "",
    doc.family_notified ? 1 : 0,
    doc.sync_version,
    result.uuid,
  );
}

export const conductReplicateService = {
  async pushDirtyDocuments(): Promise<number> {
    const db = getDb();
    const rows = await db.getAllAsync<DirtyConductRow>(
      `SELECT uuid, id, enrollment_id, incident_type_id, severity_id,
              academic_period_id, incident_date,
              COALESCE(description, '') as description,
              COALESCE(actions_taken, '') as actions_taken,
              COALESCE(family_notified, 0) as family_notified,
              sync_version
       FROM conduct_incidents
       WHERE sync_status = 'pending'
       ORDER BY updated_at ASC
       LIMIT ${SYNC_BATCH_SIZE}`,
    );

    if (rows.length === 0) return 0;

    const documents = rows.map((row) => ({
      uuid: row.uuid,
      base_rev: row.sync_version,
      enrollment_id: row.enrollment_id,
      incident_type_id: row.incident_type_id,
      severity_id: row.severity_id,
      academic_period_id: row.academic_period_id,
      incident_date: row.incident_date,
      description: row.description,
      actions_taken: row.actions_taken,
      family_notified: row.family_notified === 1,
      device_origin: "mobile",
    }));

    let results: ReplicatePushResult[];
    try {
      const response = await apiClient.post<ResponseApi<ReplicatePushResponse>>(
        "/api/behavior/conduct-incidents/replicate/push/",
        { documents },
      );
      results = response.data?.data?.results ?? [];
    } catch (err) {
      console.warn("Push dirty conduct incidents failed:", err);
      return 0;
    }

    let applied = 0;
    for (const result of results) {
      if (result.status === "APPLIED" || result.status === "CONFLICT") {
        if (result.status === "APPLIED") applied += 1;
        await applyServerDocument(result);
      }
    }

    return applied;
  },

  async countDirty(): Promise<number> {
    const db = getDb();
    const row = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM conduct_incidents WHERE sync_status = 'pending'",
    );
    return row?.count ?? 0;
  },

  async pullChanges(since: string, academicPeriodId?: number): Promise<number> {
    const params = new URLSearchParams({ since });
    if (academicPeriodId != null) {
      params.set("academic_period_id", String(academicPeriodId));
    }

    try {
      const response = await apiClient.get<
        ResponseApi<{ results: Record<string, unknown>[] }>
      >(
        `/api/behavior/conduct-incidents/replicate/changes/?${params.toString()}`,
      );

      const results = response.data?.data?.results ?? [];
      let applied = 0;
      for (const doc of results) {
        if (await applyReplicateDocument("conduct_incident", doc)) {
          applied += 1;
        }
      }
      return applied;
    } catch (err) {
      console.warn("Pull changes for conduct incident failed:", err);
      return 0;
    }
  },
};

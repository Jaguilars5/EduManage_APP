import { getDb } from "../../../shared/database/database";
import { generateUUID } from "../../../shared/utils/crypto";
import { conductReplicateService } from "./conductReplicate.service";
import type { ConductIncidentT, CreateConductIncidentPayload } from "../types/behavior.types";

function mapLocalIncident(row: {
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
  sync_status: string;
}): ConductIncidentT {
  return {
    id: row.id ?? 0,
    uuid: row.uuid,
    enrollment: row.enrollment_id,
    enrollment_name: "",
    incident_type: row.incident_type_id,
    incident_type_name: "",
    severity: row.severity_id,
    severity_name: "",
    academic_period: row.academic_period_id,
    academic_period_name: "",
    incident_date: row.incident_date,
    description: row.description ?? "",
    actions_taken: row.actions_taken ?? "",
    family_notified: row.family_notified === 1,
    sync_version: row.sync_version,
    sync_status: row.sync_status,
  };
}

export const behaviorRepo = {
  async cacheIncidents(items: ConductIncidentT[]): Promise<void> {
    const db = getDb();
    for (const n of items) {
      const local = await db.getFirstAsync<{ sync_status: string }>(
        "SELECT sync_status FROM conduct_incidents WHERE uuid = ?",
        n.uuid,
      );
      if (local?.sync_status === "pending") continue;

      await db.runAsync(
        `INSERT OR REPLACE INTO conduct_incidents
          (uuid, id, enrollment_id, incident_type_id, severity_id, academic_period_id,
           incident_date, description, actions_taken, family_notified,
           sync_version, sync_status, device_origin, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 'server', datetime('now'))`,
        n.uuid,
        n.id,
        n.enrollment,
        n.incident_type,
        n.severity,
        n.academic_period,
        n.incident_date,
        n.description ?? "",
        n.actions_taken ?? "",
        n.family_notified ? 1 : 0,
        n.sync_version,
      );
    }
  },

  async getLocalPending(): Promise<ConductIncidentT[]> {
    const db = getDb();
    const rows = await db.getAllAsync<Parameters<typeof mapLocalIncident>[0]>(
      `SELECT uuid, id, enrollment_id, incident_type_id, severity_id, academic_period_id,
              incident_date, COALESCE(description, '') as description,
              COALESCE(actions_taken, '') as actions_taken,
              COALESCE(family_notified, 0) as family_notified,
              sync_version, sync_status
       FROM conduct_incidents WHERE sync_status = 'pending'`,
    );
    return rows.map(mapLocalIncident);
  },

  async getAllIncidents(): Promise<ConductIncidentT[]> {
    const db = getDb();
    const rows = await db.getAllAsync<Parameters<typeof mapLocalIncident>[0]>(
      `SELECT uuid, id, enrollment_id, incident_type_id, severity_id, academic_period_id,
              incident_date, COALESCE(description, '') as description,
              COALESCE(actions_taken, '') as actions_taken,
              COALESCE(family_notified, 0) as family_notified,
              sync_version, sync_status
       FROM conduct_incidents
       ORDER BY incident_date DESC`,
    );
    return rows.map(mapLocalIncident);
  },

  async createIncident(
    payload: CreateConductIncidentPayload,
    isOnline: boolean,
  ): Promise<ConductIncidentT> {
    const db = getDb();
    const uuid = generateUUID();

    await db.runAsync(
      `INSERT INTO conduct_incidents
        (uuid, id, enrollment_id, incident_type_id, severity_id, academic_period_id,
         incident_date, description, actions_taken, family_notified,
         sync_version, sync_status, device_origin, created_at, updated_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending', 'mobile', datetime('now'), datetime('now'))`,
      uuid,
      payload.enrollment,
      payload.incident_type,
      payload.severity,
      payload.academic_period,
      payload.incident_date,
      payload.description ?? "",
      payload.actions_taken ?? "",
      payload.family_notified ? 1 : 0,
    );

    if (isOnline) {
      await conductReplicateService.pushDirtyDocuments();
    }

    const row = await db.getFirstAsync<Parameters<typeof mapLocalIncident>[0]>(
      `SELECT uuid, id, enrollment_id, incident_type_id, severity_id, academic_period_id,
              incident_date, COALESCE(description, '') as description,
              COALESCE(actions_taken, '') as actions_taken,
              COALESCE(family_notified, 0) as family_notified,
              sync_version, sync_status
       FROM conduct_incidents WHERE uuid = ?`,
      uuid,
    );

    if (!row) {
      throw new Error("No se pudo guardar el incidente localmente");
    }

    return mapLocalIncident(row);
  },
};

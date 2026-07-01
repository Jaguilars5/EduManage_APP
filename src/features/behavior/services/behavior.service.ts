import apiClient from "../../../shared/services/api.client";
import { getDb } from "../../../shared/database/database";
import { generateUUID } from "../../../shared/utils/crypto";
import { conductReplicateService } from "./conductReplicate.service";
import type {
  ResponseApi,
  PaginatedData,
} from "../../../shared/types/api.types";
import type {
  TeacherSubjectSection,
  Enrollment,
  AcademicPeriod,
} from "../../../shared/types/attendance.types";
import type {
  ConductIncidentT,
  IncidentTypeT,
  SeverityT,
  CreateConductIncidentPayload,
} from "../types/behavior.types";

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

export const behaviorService = {
  async fetchIncidents(isOnline: boolean): Promise<ConductIncidentT[]> {
    const db = getDb();

    if (isOnline) {
      const { data } = await apiClient.get<
        ResponseApi<PaginatedData<ConductIncidentT>>
      >("/api/behavior/conduct-incidents/?page_size=100");
      const incidents = data.data?.results ?? [];

      for (const n of incidents) {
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

      const pending = await db.getAllAsync<
        Parameters<typeof mapLocalIncident>[0]
      >(
        `SELECT uuid, id, enrollment_id, incident_type_id, severity_id, academic_period_id,
                incident_date, COALESCE(description, '') as description,
                COALESCE(actions_taken, '') as actions_taken,
                COALESCE(family_notified, 0) as family_notified,
                sync_version, sync_status
         FROM conduct_incidents WHERE sync_status = 'pending'`,
      );

      const pendingUuids = new Set(pending.map((p) => p.uuid));
      const merged = [
        ...incidents.filter((i) => !pendingUuids.has(i.uuid)),
        ...pending.map(mapLocalIncident),
      ];
      return merged.sort((a, b) =>
        b.incident_date.localeCompare(a.incident_date),
      );
    }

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

  async fetchIncidentTypes(): Promise<IncidentTypeT[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<IncidentTypeT>>
    >("/api/behavior/incident-types/?page_size=100");
    return data.data?.results ?? [];
  },

  async fetchSeverities(): Promise<SeverityT[]> {
    const { data } = await apiClient.get<ResponseApi<PaginatedData<SeverityT>>>(
      "/api/behavior/severities/?page_size=100",
    );
    return data.data?.results ?? [];
  },

  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<TeacherSubjectSection>>
    >(`/api/academic/teacher-subject-sections/?user=${userId}&is_active=true`);
    return data.data?.results ?? [];
  },

  async fetchEnrollments(sectionId: number): Promise<Enrollment[]> {
    const { data } = await apiClient.get<ResponseApi<Enrollment[]>>(
      `/api/students/enrollments/by-section/?section_id=${sectionId}&status=ACT`,
    );
    return data.data ?? [];
  },

  async fetchAcademicPeriods(): Promise<AcademicPeriod[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<AcademicPeriod>>
    >("/api/academic/academic-periods/");
    return data.data?.results ?? [];
  },
};

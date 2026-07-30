import apiClient from "../../../shared/services/api.client";
import { getDb } from "../../../shared/database/database";
import { SYNC_BATCH_SIZE } from "../../../constants/index";
import type { ResponseApi } from "../../../shared/types/api.types";

type ReplicatePushResult = {
  uuid: string;
  status: "APPLIED" | "CONFLICT" | "REJECTED";
  rev?: number;
  message?: string;
  document?: {
    id: number;
    uuid: string;
    sync_version: number;
    attendance_status: number;
    absence_type: number | null;
    observation: string;
    enrollment: number;
    teacher_subject_section: number;
    academic_period: number;
    class_schedule: number | null;
    attendance_date: string;
  };
};

type PushDirtyResult = {
  applied: number;
  rejected: { uuid: string; message: string }[];
  conflicts: { uuid: string; message: string }[];
  pendingUuids: string[];
};

type ReplicatePushResponse = {
  results: ReplicatePushResult[];
  applied: number;
  conflicts: number;
};

type DirtyAttendanceRow = {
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
};

export const attendanceReplicateService = {
  async pushDirtyDocuments(options?: {
    uuids?: string[];
    requireApplied?: boolean;
  }): Promise<PushDirtyResult> {
    const db = getDb();
    const uuidFilter =
      options?.uuids && options.uuids.length > 0
        ? ` AND uuid IN (${options.uuids.map(() => "?").join(",")})`
        : "";
    const uuidParams = options?.uuids ?? [];

    const rows = await db.getAllAsync<DirtyAttendanceRow>(
      `SELECT uuid, id, enrollment_id, teacher_subject_section_id, academic_period_id,
              attendance_status_id, absence_type_id, attendance_date,
              COALESCE(observation, '') as observation, sync_version, class_schedule_id
       FROM attendance
       WHERE sync_status = 'pending'${uuidFilter}
       ORDER BY updated_at ASC
       LIMIT ${SYNC_BATCH_SIZE}`,
      ...uuidParams,
    );

    if (rows.length === 0) {
      return { applied: 0, rejected: [], conflicts: [], pendingUuids: [] };
    }

    const documents = rows.map((row) => ({
      uuid: row.uuid,
      base_rev: row.sync_version,
      enrollment_id: row.enrollment_id,
      teacher_subject_section_id: row.teacher_subject_section_id,
      academic_period_id: row.academic_period_id,
      attendance_date: row.attendance_date,
      attendance_status_id: row.attendance_status_id,
      absence_type_id: row.absence_type_id,
      observation: row.observation,
      class_schedule_id: row.class_schedule_id,
      device_origin: "mobile",
    }));

    let results: ReplicatePushResult[];
    try {
      const response = await apiClient.post<ResponseApi<ReplicatePushResponse>>(
        "/api/attendance/attendances/replicate/push/",
        { documents },
      );
      results = response.data?.data?.results ?? [];
    } catch (err) {
      console.warn("Push dirty attendance failed (network):", err);
      if (options?.requireApplied) {
        throw new Error("No se pudo conectar con el servidor para sincronizar.");
      }
      return {
        applied: 0,
        rejected: [],
        conflicts: [],
        pendingUuids: rows.map((r) => r.uuid),
      };
    }

    let applied = 0;
    const rejected: { uuid: string; message: string }[] = [];
    const conflicts: { uuid: string; message: string }[] = [];

    for (const result of results) {
      if (result.status === "REJECTED") {
        rejected.push({
          uuid: result.uuid,
          message: result.message ?? "Rechazado por el servidor",
        });
        continue;
      }

      if (result.status === "CONFLICT") {
        if (result.document) {
          const doc = result.document;
          await db.runAsync(
            `UPDATE attendance SET
              id = ?, enrollment_id = ?, teacher_subject_section_id = ?,
              academic_period_id = ?, attendance_status_id = ?, absence_type_id = ?,
              attendance_date = ?, observation = ?, class_schedule_id = ?,
              sync_version = ?, sync_status = 'synced', updated_at = datetime('now')
             WHERE uuid = ?`,
            doc.id,
            doc.enrollment,
            doc.teacher_subject_section,
            doc.academic_period,
            doc.attendance_status,
            doc.absence_type,
            doc.attendance_date,
            doc.observation ?? "",
            doc.class_schedule,
            doc.sync_version,
            result.uuid,
          );
        }
        conflicts.push({
          uuid: result.uuid,
          message:
            result.message ??
            "Conflicto de versión. Recargue la lista e intente de nuevo.",
        });
        continue;
      }

      if (result.status === "APPLIED" && result.document) {
        applied += 1;
        const doc = result.document;
        await db.runAsync(
          `UPDATE attendance SET
            id = ?, enrollment_id = ?, teacher_subject_section_id = ?,
            academic_period_id = ?, attendance_status_id = ?, absence_type_id = ?,
            attendance_date = ?, observation = ?, class_schedule_id = ?,
            sync_version = ?, sync_status = 'synced', updated_at = datetime('now')
           WHERE uuid = ?`,
          doc.id,
          doc.enrollment,
          doc.teacher_subject_section,
          doc.academic_period,
          doc.attendance_status,
          doc.absence_type,
          doc.attendance_date,
          doc.observation ?? "",
          doc.class_schedule,
          doc.sync_version,
          result.uuid,
        );
      } else if (result.status === "APPLIED") {
        applied += 1;
        await db.runAsync(
          `UPDATE attendance SET sync_status = 'synced', updated_at = datetime('now')
           WHERE uuid = ?`,
          result.uuid,
        );
      }
    }

    const pendingRows = await db.getAllAsync<{ uuid: string }>(
      `SELECT uuid FROM attendance WHERE sync_status = 'pending'${uuidFilter}`,
      ...uuidParams,
    );
    const pendingUuids = pendingRows.map((r) => r.uuid);

    if (options?.requireApplied) {
      if (rejected.length > 0) {
        const msgs = rejected.map((r) => r.message).join("; ");
        throw new Error(`${rejected.length} registro(s) rechazado(s): ${msgs}`);
      }
      if (conflicts.length > 0) {
        const msgs = conflicts.map((c) => c.message).join("; ");
        throw new Error(`${conflicts.length} conflicto(s): ${msgs}`);
      }
      if (rows.length > 0 && applied === 0) {
        throw new Error("El servidor no aplicó los cambios de asistencia.");
      }
      if (pendingUuids.length > 0) {
        throw new Error(
          "Quedaron registros de asistencia sin sincronizar con el servidor.",
        );
      }
    }

    return { applied, rejected, conflicts, pendingUuids };
  },

  async countDirty(): Promise<number> {
    const db = getDb();
    const row = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM attendance WHERE sync_status = 'pending'",
    );
    return row?.count ?? 0;
  },
};

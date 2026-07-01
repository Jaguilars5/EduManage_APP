import apiClient from "../../../shared/services/api.client";
import { getDb } from "../../../shared/database/database";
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
  async pushDirtyDocuments(): Promise<number> {
    const db = getDb();
    const rows = await db.getAllAsync<DirtyAttendanceRow>(
      `SELECT uuid, id, enrollment_id, teacher_subject_section_id, academic_period_id,
              attendance_status_id, absence_type_id, attendance_date,
              COALESCE(observation, '') as observation, sync_version, class_schedule_id
       FROM attendance
       WHERE sync_status = 'pending'
       ORDER BY updated_at ASC
       LIMIT 50`,
    );

    if (rows.length === 0) return 0;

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
    } catch {
      return 0;
    }

    let applied = 0;
    for (const result of results) {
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
      } else if (result.status === "CONFLICT" && result.document) {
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
    }

    return applied;
  },

  async countDirty(): Promise<number> {
    const db = getDb();
    const row = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM attendance WHERE sync_status = 'pending'",
    );
    return row?.count ?? 0;
  },
};

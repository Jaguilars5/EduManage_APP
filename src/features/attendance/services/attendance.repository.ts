import { getDb } from "../../../shared/database/database";
import { generateUUID } from "../../../shared/utils/crypto";
import { queueService } from "../../sync/services/queue.service";
import { attendanceReplicateService } from "./attendanceReplicate.service";
import { tssRepo } from "../../../shared/database/repositories/teacherSubjectSections.repo";
import { periodsRepo } from "../../../shared/database/repositories/academicPeriods.repo";
import type {
  TeacherSubjectSection,
  AcademicPeriod,
  AttendanceStatus,
  AbsenceType,
  AttendanceSessionStudent,
  AttendanceSessionResponse,
  ClassSchedule,
} from "../../../shared/types/attendance.types";

function ensureAttendanceUuid(
  student: AttendanceSessionStudent,
): AttendanceSessionStudent {
  if (student.attendanceUuid) return student;
  return { ...student, attendanceUuid: generateUUID() };
}

export const attendanceRepo = {
  async cacheTssOptions(items: TeacherSubjectSection[]): Promise<void> {
    await tssRepo.cache(items);
  },

  async getTssOptionsFromCache(): Promise<TeacherSubjectSection[]> {
    return tssRepo.getAllActive();
  },

  async cacheAcademicPeriods(items: AcademicPeriod[]): Promise<void> {
    await periodsRepo.cache(items);
  },

  async getAcademicPeriodsFromCache(): Promise<AcademicPeriod[]> {
    return periodsRepo.getAll();
  },

  async cacheAttendanceStatuses(items: AttendanceStatus[]): Promise<void> {
    const db = getDb();
    for (const item of items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO attendance_statuses (id, code, name, is_active)
         VALUES (?, ?, ?, ?)`,
        item.id,
        item.code,
        item.name,
        item.is_active ? 1 : 0,
      );
    }
  },

  async getAttendanceStatusesFromCache(): Promise<AttendanceStatus[]> {
    const db = getDb();
    const rows = await db.getAllAsync<{
      id: number;
      code: string;
      name: string;
    }>("SELECT * FROM attendance_statuses");
    return rows.map((s) => ({ ...s, is_active: true }));
  },

  async cacheAbsenceTypes(items: AbsenceType[]): Promise<void> {
    const db = getDb();
    for (const item of items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO absence_types (id, code, name, is_active)
         VALUES (?, ?, ?, ?)`,
        item.id,
        item.code,
        item.name,
        item.is_active ? 1 : 0,
      );
    }
  },

  async getAbsenceTypesFromCache(): Promise<AbsenceType[]> {
    const db = getDb();
    const rows = await db.getAllAsync<{
      id: number;
      code: string;
      name: string;
    }>("SELECT * FROM absence_types");
    return rows.map((t) => ({ ...t, is_active: true }));
  },

  async cacheClassSchedules(items: ClassSchedule[]): Promise<void> {
    const db = getDb();
    for (const s of items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO class_schedules 
          (id, teacher_subject_section_id, day_of_week, start_time, end_time, is_active)
         VALUES (?, ?, ?, ?, ?, ?)`,
        s.id,
        s.teacher_subject_section,
        s.day_of_week,
        s.start_time,
        s.end_time,
        s.is_active ? 1 : 0,
      );
    }
  },

  async getClassSchedulesFromCache(tssId: number): Promise<ClassSchedule[]> {
    const db = getDb();
    const rows = await db.getAllAsync<{
      id: number;
      teacher_subject_section_id: number;
      day_of_week: number;
      start_time: string;
      end_time: string;
      is_active: number;
    }>(
      `SELECT id, teacher_subject_section_id, day_of_week, start_time, end_time, is_active
       FROM class_schedules WHERE teacher_subject_section_id = ?`,
      tssId,
    );
    return rows.map((r) => ({
      id: r.id,
      teacher_subject_section: r.teacher_subject_section_id,
      day_of_week: r.day_of_week,
      start_time: r.start_time,
      end_time: r.end_time,
      is_active: !!r.is_active,
    }));
  },

  async clearStaleLocalPending(
    tssId: number,
    periodId: number,
    date: string,
    classScheduleId: number,
  ): Promise<void> {
    const db = getDb();
    const queued = await queueService.getPendingRecordUuids();
    const rows = await db.getAllAsync<{ uuid: string }>(
      `SELECT uuid FROM attendance
       WHERE teacher_subject_section_id = ? AND attendance_date = ? AND academic_period_id = ?
         AND sync_status = 'pending'
         AND (class_schedule_id = ? OR class_schedule_id IS NULL)`,
      tssId,
      date,
      periodId,
      classScheduleId,
    );

    for (const row of rows) {
      if (!queued.has(row.uuid)) {
        await db.runAsync(
          `UPDATE attendance SET sync_status = 'synced' WHERE uuid = ?`,
          row.uuid,
        );
      }
    }
  },

  async cacheAttendanceSession(
    session: AttendanceSessionResponse,
    tssId: number,
    periodId: number,
    sectionId: number,
  ): Promise<void> {
    const db = getDb();
    const queued = await queueService.getPendingRecordUuids();

    for (const row of session.students) {
      await db.runAsync(
        `INSERT OR REPLACE INTO enrollments 
          (id, student_id, section_id, student_name, section_name, enrollment_status, uuid, sync_version)
         VALUES (?, ?, ?, ?, '', 'ACT', ?, 0)`,
        row.enrollment_id,
        row.student_id,
        sectionId,
        row.student_name,
        `enrollment-${row.enrollment_id}`,
      );

      const att = row.attendance;
      if (!att) continue;

      const localPending = await db.getFirstAsync<{ sync_status: string }>(
        `SELECT sync_status FROM attendance WHERE uuid = ?`,
        att.uuid,
      );
      if (localPending?.sync_status === "pending" && queued.has(att.uuid))
        continue;

      await db.runAsync(
        `INSERT OR REPLACE INTO attendance 
          (uuid, id, enrollment_id, teacher_subject_section_id, academic_period_id,
           attendance_status_id, absence_type_id, attendance_date, observation,
           sync_version, sync_status, device_origin, class_schedule_id, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 'server', ?, datetime('now'))`,
        att.uuid,
        att.id,
        row.enrollment_id,
        tssId,
        periodId,
        att.attendance_status,
        att.absence_type ?? null,
        session.date,
        att.observation ?? "",
        att.sync_version ?? 1,
        session.class_schedule?.id ?? null,
      );
    }
  },

  async loadAttendanceSessionFromCache(
    tssId: number,
    periodId: number,
    date: string,
    sectionId: number,
    classScheduleId: number,
  ): Promise<AttendanceSessionStudent[]> {
    const db = getDb();

    const rows = await db.getAllAsync<{
      enrollment_id: number;
      student_name: string;
      uuid: string | null;
      id: number | null;
      attendance_status_id: number | null;
      absence_type_id: number | null;
      observation: string;
      sync_version: number;
      sync_status: string;
    }>(
      `SELECT e.id as enrollment_id, e.student_name,
              a.uuid, a.id, a.attendance_status_id, a.absence_type_id,
              COALESCE(a.observation, '') as observation,
              COALESCE(a.sync_version, 1) as sync_version,
              COALESCE(a.sync_status, 'pending') as sync_status
       FROM enrollments e
       LEFT JOIN attendance a
         ON a.enrollment_id = e.id
        AND a.teacher_subject_section_id = ?
        AND a.attendance_date = ?
        AND a.academic_period_id = ?
        AND (a.class_schedule_id = ? OR a.class_schedule_id IS NULL)
       WHERE e.enrollment_status = 'ACT' AND e.section_id = ?
       ORDER BY e.student_name`,
      tssId,
      date,
      periodId,
      classScheduleId,
      sectionId,
    );

    return rows.map((r) => {
      const statusId = r.attendance_status_id;
      const absenceId = r.absence_type_id;
      return ensureAttendanceUuid({
        enrollmentId: r.enrollment_id,
        studentName: r.student_name,
        attendanceId: r.id ?? undefined,
        attendanceUuid: r.uuid ?? undefined,
        attendanceStatusId: statusId,
        originalAttendanceStatusId: statusId,
        absenceTypeId: absenceId,
        originalAbsenceTypeId: absenceId,
        observation: r.observation,
        syncVersion: r.sync_version,
      });
    });
  },

  async getPendingAttendanceUuids(
    tssId: number,
    date: string,
    periodId: number,
    classScheduleId?: number,
  ): Promise<Set<string>> {
    const db = getDb();
    const scheduleFilter =
      classScheduleId != null
        ? " AND (class_schedule_id = ? OR class_schedule_id IS NULL)"
        : "";
    const params =
      classScheduleId != null
        ? [tssId, date, periodId, classScheduleId]
        : [tssId, date, periodId];
    const rows = await db.getAllAsync<{ uuid: string }>(
      `SELECT uuid FROM attendance
       WHERE teacher_subject_section_id = ? AND attendance_date = ? AND academic_period_id = ?
         AND sync_status = 'pending'${scheduleFilter}`,
      ...params,
    );
    return new Set(rows.map((r) => r.uuid));
  },

  async applyLocalPendingOverrides(
    students: AttendanceSessionStudent[],
    tssId: number,
    date: string,
    periodId: number,
    classScheduleId?: number,
  ): Promise<AttendanceSessionStudent[]> {
    const db = getDb();
    const pendingUuids = await this.getPendingAttendanceUuids(
      tssId,
      date,
      periodId,
      classScheduleId,
    );
    if (pendingUuids.size === 0) return students;

    const queuedUuids = await queueService.getPendingRecordUuids();

    const scheduleFilter =
      classScheduleId != null
        ? " AND (class_schedule_id = ? OR class_schedule_id IS NULL)"
        : "";
    const pendingParams =
      classScheduleId != null
        ? [tssId, date, periodId, classScheduleId]
        : [tssId, date, periodId];

    const localRows = await db.getAllAsync<{
      enrollment_id: number;
      uuid: string;
      id: number | null;
      attendance_status_id: number | null;
      absence_type_id: number | null;
      observation: string;
      sync_version: number;
    }>(
      `SELECT enrollment_id, uuid, id, attendance_status_id, absence_type_id,
              COALESCE(observation, '') as observation, sync_version
       FROM attendance
       WHERE teacher_subject_section_id = ? AND attendance_date = ? AND academic_period_id = ?
         AND sync_status = 'pending'${scheduleFilter}`,
      ...pendingParams,
    );

    const localByEnrollment = new Map(
      localRows.map((r) => [r.enrollment_id, r]),
    );

    return students.map((student) => {
      const local = localByEnrollment.get(student.enrollmentId);
      if (
        !local ||
        !pendingUuids.has(local.uuid) ||
        !queuedUuids.has(local.uuid)
      ) {
        return student;
      }
      return {
        ...student,
        attendanceId: local.id ?? student.attendanceId,
        attendanceUuid: local.uuid,
        attendanceStatusId: local.attendance_status_id,
        absenceTypeId: local.absence_type_id,
        observation: local.observation,
        syncVersion: local.sync_version,
      };
    });
  },

  async saveAttendance(
    records: AttendanceSessionStudent[],
    tssId: number,
    periodId: number,
    date: string,
    isOnline: boolean,
    classScheduleId?: number,
  ): Promise<string[]> {
    const db = getDb();
    const changedRecords = records.filter((r) => r.attendanceStatusId !== null);

    const savedUuids: string[] = [];

    for (const record of changedRecords) {
      const uuid = record.attendanceUuid ?? generateUUID();
      savedUuids.push(uuid);

      const existing = await db.getFirstAsync<{ sync_version: number }>(
        "SELECT sync_version FROM attendance WHERE uuid = ?",
        uuid,
      );
      const baseRev = existing?.sync_version ?? record.syncVersion;

      await db.runAsync(
        `INSERT OR REPLACE INTO attendance 
          (uuid, id, enrollment_id, teacher_subject_section_id, academic_period_id,
           attendance_status_id, absence_type_id, attendance_date, observation,
           sync_version, sync_status, device_origin, class_schedule_id, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'mobile', ?, datetime('now'))`,
        uuid,
        record.attendanceId ?? null,
        record.enrollmentId,
        tssId,
        periodId,
        record.attendanceStatusId,
        record.absenceTypeId ?? null,
        date,
        record.observation,
        baseRev,
        classScheduleId ?? null,
      );
    }

    if (isOnline) {
      await attendanceReplicateService.pushDirtyDocuments({
        uuids: savedUuids,
        requireApplied: true,
      });
    }

    return savedUuids;
  },
};

import { attendanceApi } from "./attendance.api";
import { attendanceRepo } from "./attendance.repository";
import { generateUUID } from "../../../shared/utils/crypto";
import type {
  TeacherSubjectSection,
  AcademicPeriod,
  AttendanceStatus,
  AbsenceType,
  AttendanceSessionStudent,
  ClassSchedule,
} from "../../../shared/types/attendance.types";

function mapSessionStudent(
  row: any,
): AttendanceSessionStudent {
  const att = row.attendance;
  const statusId = att?.attendance_status ?? null;
  const absenceId = att?.absence_type ?? null;
  return {
    enrollmentId: row.enrollment_id,
    studentName: row.student_name,
    attendanceId: att?.id ?? undefined,
    attendanceUuid: att?.uuid ?? undefined,
    attendanceStatusId: statusId,
    originalAttendanceStatusId: statusId,
    absenceTypeId: absenceId,
    originalAbsenceTypeId: absenceId,
    observation: att?.observation ?? "",
    syncVersion: att?.sync_version ?? 1,
  };
}

export const attendanceService = {
  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    const items = await attendanceApi.fetchTssOptions(userId);
    await attendanceRepo.cacheTssOptions(items);
    return items;
  },

  async fetchAcademicPeriods(): Promise<AcademicPeriod[]> {
    const items = await attendanceApi.fetchAcademicPeriods();
    await attendanceRepo.cacheAcademicPeriods(items);
    return items;
  },

  async fetchAttendanceStatuses(): Promise<AttendanceStatus[]> {
    const items = await attendanceApi.fetchAttendanceStatuses();
    await attendanceRepo.cacheAttendanceStatuses(items);
    return items;
  },

  async fetchAbsenceTypes(): Promise<AbsenceType[]> {
    const items = await attendanceApi.fetchAbsenceTypes();
    await attendanceRepo.cacheAbsenceTypes(items);
    return items;
  },

  async fetchClassSchedules(
    tssId: number,
    isOnline: boolean,
  ): Promise<ClassSchedule[]> {
    if (isOnline) {
      const items = await attendanceApi.fetchClassSchedules(tssId);
      await attendanceRepo.cacheClassSchedules(items);
      return items;
    }

    return attendanceRepo.getClassSchedulesFromCache(tssId);
  },

  async fetchAttendanceSession(
    tssId: number,
    periodId: number,
    date: string,
    classScheduleId: number,
    sectionId: number,
    isOnline: boolean,
  ): Promise<AttendanceSessionStudent[]> {
    if (isOnline) {
      const session = await attendanceApi.fetchAttendanceSession(
        tssId, periodId, date, classScheduleId,
      );
      if (!session) return [];

      await attendanceRepo.clearStaleLocalPending(tssId, periodId, date, classScheduleId);
      await attendanceRepo.cacheAttendanceSession(session, tssId, periodId, sectionId);

      const students = session.students
        .map(mapSessionStudent)
        .map((s: AttendanceSessionStudent) => {
          if (s.attendanceUuid) return s;
          return { ...s, attendanceUuid: generateUUID() };
        });
      return attendanceRepo.applyLocalPendingOverrides(
        students, tssId, date, periodId, classScheduleId,
      );
    }

    const students = await attendanceRepo.loadAttendanceSessionFromCache(
      tssId, periodId, date, sectionId, classScheduleId,
    );
    return attendanceRepo.applyLocalPendingOverrides(
      students, tssId, date, periodId, classScheduleId,
    );
  },

  async saveAttendance(
    records: AttendanceSessionStudent[],
    tssId: number,
    periodId: number,
    date: string,
    isOnline: boolean,
    classScheduleId?: number,
  ): Promise<string[]> {
    return attendanceRepo.saveAttendance(
      records, tssId, periodId, date, isOnline, classScheduleId,
    );
  },
};

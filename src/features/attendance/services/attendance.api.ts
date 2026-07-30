import apiClient from "../../../shared/services/api.client";
import { tssApi } from "../../../shared/api/teacherSubjectSections.api";
import { periodsApi } from "../../../shared/api/academicPeriods.api";
import { attendanceStatusesApi } from "../../../shared/api/attendanceStatuses.api";
import { DEFAULT_PAGE_SIZE } from "../../../constants/index";
import type {
  TeacherSubjectSection,
  AcademicPeriod,
  AttendanceStatus,
  AbsenceType,
  ClassSchedule,
  AttendanceSessionStudent,
  AttendanceSessionResponse,
} from "../../../shared/types/attendance.types";
import type { ResponseApi, PaginatedData } from "../../../shared/types/api.types";

function mapSessionStudent(
  row: AttendanceSessionResponse["students"][number],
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
    syncVersion: att?.sync_version ?? 0,
  };
}

export const attendanceApi = {
  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    return tssApi.fetchActive(userId);
  },

  async fetchAcademicPeriods(): Promise<AcademicPeriod[]> {
    return periodsApi.fetchAll();
  },

  async fetchAttendanceStatuses(): Promise<AttendanceStatus[]> {
    return attendanceStatusesApi.fetchStatuses();
  },

  async fetchAbsenceTypes(): Promise<AbsenceType[]> {
    return attendanceStatusesApi.fetchAbsenceTypes();
  },

  async fetchClassSchedules(tssId: number): Promise<ClassSchedule[]> {
    const all: ClassSchedule[] = [];
    let url: string | null = `/api/academic/class-schedules/?teacher_subject_section=${tssId}&page_size=${DEFAULT_PAGE_SIZE}`;
    while (url) {
      const res: { data: ResponseApi<PaginatedData<ClassSchedule>> } = await apiClient.get(url);
      const page: PaginatedData<ClassSchedule> | undefined = res.data.data;
      all.push(...(page?.results ?? []));
      url = page?.next ?? null;
    }
    return all.filter((s) => s.teacher_subject_section === tssId);
  },

  async fetchAttendanceSession(
    tssId: number,
    periodId: number,
    date: string,
    classScheduleId: number,
  ): Promise<AttendanceSessionResponse> {
    const { data } = await apiClient.get<
      ResponseApi<AttendanceSessionResponse>
    >(
      `/api/attendance/attendances/session/?teacher_subject_section=${tssId}&academic_period=${periodId}&date=${date}&class_schedule_id=${classScheduleId}`,
    );
    return data.data;
  },
};

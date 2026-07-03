export interface TeacherSubjectSection {
  id: number;
  user: number;
  subject_offering: number;
  user_name: string;
  subject_offering_name: string;
  subject_offering_section: number | null;
  subject_offering_section_name: string | null;
  is_active: boolean;
}

export interface Enrollment {
  id: number;
  student: number;
  student_name: string;
  section: number;
  section_name: string;
  enrollment_status: string;
  uuid: string;
  sync_version: number;
}

export interface Attendance {
  id: number;
  uuid: string;
  enrollment: number;
  enrollment_name: string;
  teacher_subject_section: number;
  academic_period: number;
  attendance_status: number | null;
  attendance_status_name: string | null;
  absence_type: number | null;
  attendance_date: string;
  observation: string;
  sync_version: number;
  sync_status: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceStatus {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

export interface AbsenceType {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

export interface ClassSchedule {
  id: number;
  teacher_subject_section: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export interface AcademicPeriod {
  id: number;
  code: string;
  name: string;
  start_date: string;
  end_date: string;
  year_weight: number;
  is_active: boolean;
  grades_locked?: boolean;
}

export interface AttendanceSessionStudent {
  enrollmentId: number;
  studentName: string;
  attendanceId?: number;
  attendanceUuid?: string;
  attendanceStatusId: number | null;
  originalAttendanceStatusId: number | null;
  absenceTypeId: number | null;
  originalAbsenceTypeId: number | null;
  observation: string;
  syncVersion: number;
}

/** @deprecated Use AttendanceSessionStudent */
export type RosterEntry = AttendanceSessionStudent;

export interface AttendanceSessionResponse {
  teacher_subject_section: { id: number; name: string };
  academic_period: number;
  class_schedule: {
    id: number;
    day_of_week: number;
    start_time: string | null;
    end_time: string | null;
  };
  date: string;
  students: {
    enrollment_id: number;
    student_id: number;
    student_name: string;
    attendance: {
      id: number;
      uuid: string;
      attendance_status: number | null;
      absence_type: number | null;
      observation: string;
      sync_version: number;
    } | null;
  }[];
}

export interface AttendanceRecord {
  enrollment: number;
  teacher_subject_section: number;
  academic_period: number;
  attendance_date: string;
  attendance_status: number;
  absence_type?: number | null;
  observation?: string;
  class_schedule?: number | null;
}

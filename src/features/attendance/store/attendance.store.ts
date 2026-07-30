import { create } from "zustand";
import {
  TeacherSubjectSection,
  AcademicPeriod,
  AttendanceStatus,
  AbsenceType,
  AttendanceSessionStudent,
  ClassSchedule,
} from "../../../shared/types/attendance.types";
import type { ScheduleWindowContext } from "../utils/scheduleWindow";
import { canEditAttendanceStatus } from "../utils/scheduleWindow";

interface AttendanceState {
  tssOptions: TeacherSubjectSection[];
  selectedTss: TeacherSubjectSection | null;
  academicPeriods: AcademicPeriod[];
  selectedPeriod: AcademicPeriod | null;
  attendanceStatuses: AttendanceStatus[];
  absenceTypes: AbsenceType[];
  classSchedules: ClassSchedule[];
  sessionStudents: AttendanceSessionStudent[];
  scheduleWindow: ScheduleWindowContext | null;
  sessionError: string | null;
  isLoading: boolean;
  isLoadingSchedules: boolean;
  isSaving: boolean;
  loaded: boolean;

  setTssOptions: (options: TeacherSubjectSection[]) => void;
  setSelectedTss: (tss: TeacherSubjectSection | null) => void;
  setAcademicPeriods: (periods: AcademicPeriod[]) => void;
  setSelectedPeriod: (period: AcademicPeriod | null) => void;
  setAttendanceStatuses: (statuses: AttendanceStatus[]) => void;
  setAbsenceTypes: (types: AbsenceType[]) => void;
  setClassSchedules: (schedules: ClassSchedule[]) => void;
  setSessionStudents: (students: AttendanceSessionStudent[]) => void;
  setScheduleWindow: (window: ScheduleWindowContext | null) => void;
  setSessionError: (error: string | null) => void;
  updateSessionStudent: (
    enrollmentId: number,
    entry: Partial<AttendanceSessionStudent>,
  ) => void;
  markAllPresent: (presentStatusId: number) => void;
  setLoading: (loading: boolean) => void;
  setLoadingSchedules: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  setLoaded: (loaded: boolean) => void;
  reset: () => void;
}

const initialState = {
  tssOptions: [],
  selectedTss: null,
  academicPeriods: [],
  selectedPeriod: null,
  attendanceStatuses: [],
  absenceTypes: [],
  classSchedules: [],
  sessionStudents: [],
  scheduleWindow: null,
  sessionError: null,
  isLoading: false,
  isLoadingSchedules: false,
  isSaving: false,
  loaded: false,
};

export const useAttendanceStore = create<AttendanceState>((set) => ({
  ...initialState,

  setTssOptions: (options) => set({ tssOptions: options }),
  setSelectedTss: (tss) => set({ selectedTss: tss }),
  setAcademicPeriods: (periods) => set({ academicPeriods: periods }),
  setSelectedPeriod: (period) => set({ selectedPeriod: period }),
  setAttendanceStatuses: (statuses) => set({ attendanceStatuses: statuses }),
  setAbsenceTypes: (types) => set({ absenceTypes: types }),
  setClassSchedules: (schedules) => set({ classSchedules: schedules }),
  setSessionStudents: (students) =>
    set({ sessionStudents: students, loaded: true, sessionError: null }),
  setScheduleWindow: (window) => set({ scheduleWindow: window }),
  setSessionError: (error) => set({ sessionError: error }),
  updateSessionStudent: (enrollmentId, entry) =>
    set((state) => ({
      sessionStudents: state.sessionStudents.map((s) =>
        s.enrollmentId === enrollmentId ? { ...s, ...entry, isTouched: true } : s,
      ),
    })),
  markAllPresent: (presentStatusId) =>
    set((state) => ({
      sessionStudents: state.sessionStudents.map((s) => {
        const { allowed } = canEditAttendanceStatus(s, state.scheduleWindow);
        if (!allowed) return s;
        return {
          ...s,
          attendanceStatusId: presentStatusId,
          absenceTypeId: null,
          isTouched: true,
        };
      }),
      sessionError: null,
    })),
  setLoading: (loading) => set({ isLoading: loading }),
  setLoadingSchedules: (loading) => set({ isLoadingSchedules: loading }),
  setSaving: (saving) => set({ isSaving: saving }),
  setLoaded: (loaded) => set({ loaded }),
  reset: () => set(initialState),
}));

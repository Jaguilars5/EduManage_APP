import { useCallback } from "react";
import { useAttendanceStore } from "../store/attendance.store";
import { attendanceService } from "../services/attendance.service";
import { useNetworkStore } from "../../../shared/services/network.service";
import { useAuthStore } from "../../auth/store/auth.store";
import { useSessionStore } from "../../../shared/store/session.store";
import { getDb } from "../../../shared/database/database";
import {
  canEditAttendanceStatus,
  getScheduleWindowLockReason,
  isAttendanceStatusChanging,
} from "../utils/scheduleWindow";

import type { TeacherSubjectSection } from "../../../shared/types/attendance.types";

const syncWithSession = (tss: TeacherSubjectSection[]) => {
  const session = useSessionStore.getState();
  const store = useAttendanceStore.getState();

  const subject = session.selectedSubject;
  if (subject) {
    const matched = tss.find((t) => t.id === subject.id);
    store.setSelectedTss(matched ?? subject);
  }
  if (session.currentPeriod) {
    store.setSelectedPeriod(session.currentPeriod);
  }
};

export const useAttendance = () => {
  const store = useAttendanceStore();
  const isConnected = useNetworkStore((s) => s.isConnected);
  const user = useAuthStore((s) => s.user);

  const loadOptions = useCallback(async () => {
    if (!user) return;
    store.setLoading(true);

    try {
      if (isConnected) {
        const [tss, periods, statuses, types] = await Promise.all([
          attendanceService.fetchTssOptions(user.id),
          attendanceService.fetchAcademicPeriods(),
          attendanceService.fetchAttendanceStatuses(),
          attendanceService.fetchAbsenceTypes(),
        ]);

        store.setTssOptions(tss);
        store.setAcademicPeriods(periods);
        store.setAttendanceStatuses(statuses);
        store.setAbsenceTypes(types);

        const today = new Date().toISOString().split("T")[0];
        const currentPeriod = periods.find(
          (p) => p.start_date <= today && p.end_date >= today,
        );
        if (currentPeriod) {
          store.setSelectedPeriod(currentPeriod);
        }

        syncWithSession(tss);
      } else {
        await loadOptionsFromCache();
        syncWithSession(useAttendanceStore.getState().tssOptions);
      }
    } finally {
      store.setLoading(false);
    }
  }, [user, isConnected]);

  const loadSchedules = useCallback(
    async (tssId: number) => {
      store.setLoadingSchedules(true);
      try {
        const schedules = await attendanceService.fetchClassSchedules(
          tssId,
          isConnected,
        );
        store.setClassSchedules(schedules);
      } catch (err) {
        console.warn("Failed to load class schedules, using empty list:", err);
        store.setClassSchedules([]);
      } finally {
        store.setLoadingSchedules(false);
      }
    },
    [isConnected],
  );

  const loadSession = useCallback(
    async (
      tssId: number,
      date: string,
      periodId: number,
      classScheduleId: number,
    ) => {
      const st = useAttendanceStore.getState();
      st.setLoading(true);
      st.setSessionError(null);
      try {
        const tss = st.tssOptions.find((t) => t.id === tssId);
        const sectionId = tss?.subject_offering_section;
        if (!sectionId) return;

        const schedule = st.classSchedules.find((s) => s.id === classScheduleId);
        st.setScheduleWindow(
          schedule
            ? {
                startTime: schedule.start_time ?? "",
                endTime: schedule.end_time ?? "",
                attendanceDate: date,
              }
            : null,
        );

        const students = await attendanceService.fetchAttendanceSession(
          tssId,
          periodId,
          date,
          classScheduleId,
          sectionId,
          isConnected,
        );
        st.setSessionStudents(students);
      } finally {
        useAttendanceStore.getState().setLoading(false);
      }
    },
    [isConnected],
  );

  const updateSessionStudent = useCallback(
    (
      enrollmentId: number,
      entry: Partial<import("../../../shared/types/attendance.types").AttendanceSessionStudent>,
    ) => {
      const state = useAttendanceStore.getState();
      const student = state.sessionStudents.find(
        (s) => s.enrollmentId === enrollmentId,
      );
      if (!student) return;

      const affectsStatus =
        ("attendanceStatusId" in entry &&
          entry.attendanceStatusId !== student.attendanceStatusId) ||
        ("absenceTypeId" in entry &&
          entry.absenceTypeId !== student.absenceTypeId);

      if (affectsStatus) {
        const nextEntry = { ...student, ...entry };
        const { allowed, reason } = canEditAttendanceStatus(
          nextEntry,
          state.scheduleWindow,
        );
        if (!allowed) {
          state.setSessionError(
            reason ?? "No puede modificar la asistencia fuera de horario.",
          );
          return;
        }
      }

      state.setSessionError(null);
      state.updateSessionStudent(enrollmentId, entry);
    },
    [],
  );

  const markAllPresent = useCallback(() => {
    const state = useAttendanceStore.getState();
    const presentStatus = state.attendanceStatuses.find(
      (s) => s.code === "PRESENTE",
    );
    if (!presentStatus) {
      state.setSessionError("No se encontró el estado Presente.");
      return;
    }

    if (getScheduleWindowLockReason(state.scheduleWindow) !== null) {
      return;
    }

    const editableCount = state.sessionStudents.filter((s) =>
      canEditAttendanceStatus(s, state.scheduleWindow).allowed,
    ).length;

    if (editableCount === 0) {
      state.setSessionError(
        "No hay estudiantes que se puedan marcar en este momento.",
      );
      return;
    }

    state.markAllPresent(presentStatus.id);
  }, []);

  const save = useCallback(
    async (date: string, classScheduleId?: number) => {
      const state = useAttendanceStore.getState();
      const tss = state.selectedTss;
      const period = state.selectedPeriod;
      if (!tss || !period) return;

      const changed = state.sessionStudents.filter((entry) =>
        isAttendanceStatusChanging(entry),
      );
      const blocked = changed.filter(
        (entry) =>
          !canEditAttendanceStatus(entry, state.scheduleWindow).allowed,
      );
      if (blocked.length > 0) {
        const { reason } = canEditAttendanceStatus(
          blocked[0],
          state.scheduleWindow,
        );
        throw new Error(
          reason ??
            "No se puede modificar asistencia fuera del horario de clase.",
        );
      }

      if (
        getScheduleWindowLockReason(state.scheduleWindow) === "before_class"
      ) {
        throw new Error(
          "La clase aún no ha comenzado. Espere al horario de clase para registrar asistencia.",
        );
      }

      state.setSaving(true);
      try {
        await attendanceService.saveAttendance(
          state.sessionStudents,
          tss.id,
          period.id,
          date,
          isConnected,
          classScheduleId,
        );
        if (isConnected && classScheduleId) {
          // Cargar siempre después de guardar — la serialized DB garantiza que
          // la escritura ya se completó cuando loadSession lee los datos.
          await loadSession(tss.id, date, period.id, classScheduleId);
        }
      } finally {
        useAttendanceStore.getState().setSaving(false);
      }
    },
    [isConnected, loadSession],
  );

  return {
    ...store,
    loadOptions,
    loadSchedules,
    loadSession,
    save,
    updateSessionStudent,
    markAllPresent,
  };
};

async function loadOptionsFromCache(): Promise<void> {
  const db = getDb();

  const tss = await db.getAllAsync<{
    id: number;
    subject_offering_name: string;
    subject_offering_section: number;
    subject_offering_section_name: string;
    user_id: number;
    subject_offering_id: number;
    is_active: number;
  }>("SELECT * FROM teacher_subject_sections");

  const periods = await db.getAllAsync<{
    id: number;
    code: string;
    name: string;
    start_date: string;
    end_date: string;
    year_weight: number;
    is_active: number;
  }>("SELECT * FROM academic_periods");

  const statuses = await db.getAllAsync<{
    id: number;
    code: string;
    name: string;
    is_active: number;
  }>("SELECT id, code, name, is_active FROM attendance_statuses");

  const types = await db.getAllAsync<{
    id: number;
    code: string;
    name: string;
    is_active: number;
  }>("SELECT id, code, name, is_active FROM absence_types");

  const store = useAttendanceStore.getState();
  store.setTssOptions(
    tss.map((t) => ({
      id: t.id,
      user: t.user_id,
      subject_offering: t.subject_offering_id,
      user_name: "",
      subject_offering_name: t.subject_offering_name,
      subject_offering_section: t.subject_offering_section,
      subject_offering_section_name: t.subject_offering_section_name,
      is_active: !!t.is_active,
    })),
  );
  const mappedPeriods = periods.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    start_date: p.start_date,
    end_date: p.end_date,
    year_weight: p.year_weight,
    is_active: !!p.is_active,
  }));
  store.setAcademicPeriods(mappedPeriods);

  const today = new Date().toISOString().split("T")[0];
  const currentPeriod = mappedPeriods.find(
    (p) => p.start_date <= today && p.end_date >= today,
  );
  if (currentPeriod) {
    store.setSelectedPeriod(currentPeriod);
  }
  store.setAttendanceStatuses(
    statuses.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      is_active: !!s.is_active,
    })),
  );
  store.setAbsenceTypes(
    types.map((t) => ({
      id: t.id,
      code: t.code,
      name: t.name,
      is_active: !!t.is_active,
    })),
  );
}

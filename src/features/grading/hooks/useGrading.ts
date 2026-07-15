import { useCallback } from "react";
import { useGradingStore } from "../store/grading.store";
import { gradingService } from "../services/grading.service";
import { useAuthStore } from "../../auth/store/auth.store";
import { useNetworkStore } from "../../../shared/services/network.service";
import {
  canEditStudentScore,
  getGlobalGradingLockReason,
  hasInvalidRosterScores,
  rosterHasChanges,
} from "../utils/grading.utils";
import type { TeacherSubjectSection } from "../../../shared/types/attendance.types";

export function useGrading() {
  const store = useGradingStore();
  const user = useAuthStore((s) => s.user);
  const isConnected = useNetworkStore((s) => s.isConnected);

  const loadOptions = useCallback(async () => {
    if (!user) return;
    store.setLoading(true);
    try {
      const tss = await gradingService.fetchTssOptions(user.id);
      store.setTssOptions(tss);
    } finally {
      store.setLoading(false);
    }
  }, [user]);

  const selectTss = useCallback(async (tss: TeacherSubjectSection | null) => {
    if (!tss) {
      store.setSelectedTss(null);
      store.setActivities([]);
      store.setEnrollments([]);
      store.setRoster([]);
      store.setGradingContext(null);
      store.setMaxScore(null);
      return;
    }
    store.setSelectedTss(tss);
    store.setLoading(true);
    try {
      const sectionId = tss.subject_offering_section;
      if (!sectionId) return;
      const [activities, enrollments] = await Promise.all([
        gradingService.fetchActivities(tss.id),
        gradingService.fetchEnrollments(sectionId, isConnected),
      ]);
      store.setActivities(activities);
      store.setEnrollments(enrollments);
    } finally {
      store.setLoading(false);
    }
  }, []);

  const selectActivity = useCallback(
    async (activityId: number) => {
      const activity = store.activities.find((a) => a.id === activityId);
      const tss = store.selectedTss;
      if (!activity || !tss) return;

      store.setSelectedActivity(activity);
      store.setLoading(true);
      try {
        const { roster, gradingContext, maxScore } =
          await gradingService.fetchRosterWithContext(
            activityId,
            tss.id,
            activity,
            store.enrollments,
            isConnected,
          );
        store.setRoster(roster);
        store.setGradingContext(gradingContext);
        store.setMaxScore(maxScore);
      } finally {
        store.setLoading(false);
      }
    },
    [isConnected, store.activities, store.enrollments, store.selectedTss],
  );

  const updateScore = useCallback(
    (enrollmentId: number, numericScore: number | null) => {
      const { roster, gradingContext } = useGradingStore.getState();
      const entry = roster.find((e) => e.enrollmentId === enrollmentId);
      if (
        entry &&
        !canEditStudentScore(entry, gradingContext).allowed &&
        entry.originalNumericScore !== null
      ) {
        return;
      }
      store.updateRosterEntry(enrollmentId, { numericScore });
    },
    [],
  );

  const save = useCallback(async () => {
    const state = useGradingStore.getState();
    const tss = state.selectedTss;
    const activity = state.selectedActivity;
    const { roster, gradingContext, maxScore } = state;
    if (!tss || !activity) return;

    if (getGlobalGradingLockReason(gradingContext)) {
      throw new Error(
        "No se pueden guardar calificaciones: el período no está habilitado.",
      );
    }

    const blockedChanges = roster.filter((entry) => {
      const scoreChanged =
        entry.numericScore !== entry.originalNumericScore &&
        !(entry.numericScore === null && entry.originalNumericScore === null);
      return (
        scoreChanged && !canEditStudentScore(entry, gradingContext).allowed
      );
    });
    if (blockedChanges.length > 0) {
      throw new Error(
        "Hay cambios de nota bloqueados por la fecha de entrega. Extienda el plazo o revierta esos valores.",
      );
    }

    const dirtyWithData = roster.filter(
      (r) =>
        r.isDirty && (r.numericScore !== null || r.observation.trim() !== ""),
    );
    if (dirtyWithData.length === 0) {
      throw new Error("Ingrese al menos una calificación antes de guardar.");
    }

    if (hasInvalidRosterScores(roster, maxScore)) {
      throw new Error(
        "Hay notas fuera del rango permitido. Revise los valores ingresados.",
      );
    }

    store.setSaving(true);
    try {
      await gradingService.saveNotes(
        roster,
        activity.id,
        tss.id,
        isConnected,
      );
      const refreshedRoster = roster.map((r) => ({
        ...r,
        originalNumericScore: r.numericScore,
        originalObservation: r.observation,
        isDirty: false,
      }));
      store.setRoster(refreshedRoster);
    } finally {
      store.setSaving(false);
    }
  }, [isConnected]);

  const extendDueDate = useCallback(
    async (dueDate: string, reason: string) => {
      const { gradingContext, selectedActivity } = useGradingStore.getState();
      if (!gradingContext || !selectedActivity) return;

      await gradingService.extendDueDate(gradingContext, dueDate, reason);

      const updatedContext = { ...gradingContext, dueDate };
      store.setGradingContext(updatedContext);
      store.setSelectedActivity({ ...selectedActivity, due_date: dueDate });
    },
    [],
  );

  const reloadActivity = useCallback(async () => {
    const activity = useGradingStore.getState().selectedActivity;
    if (activity) await selectActivity(activity.id);
  }, [selectActivity]);

  const periodBlocked = !!getGlobalGradingLockReason(store.gradingContext);
  const hasChanges = rosterHasChanges(store.roster);
  const canSave =
    !store.isSaving &&
    !periodBlocked &&
    !hasInvalidRosterScores(store.roster, store.maxScore) &&
    hasChanges;

  return {
    ...store,
    loadOptions,
    selectTss,
    selectActivity,
    updateScore,
    save,
    extendDueDate,
    reloadActivity,
    canSave,
    periodBlocked,
    hasChanges,
  };
}

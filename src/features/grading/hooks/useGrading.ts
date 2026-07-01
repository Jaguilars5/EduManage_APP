import { useCallback } from "react";
import { useGradingStore } from "../store/grading.store";
import { gradingService } from "../services/grading.service";
import { useAuthStore } from "../../auth/store/auth.store";
import { useNetworkStore } from "../../../shared/services/network.service";
import type { EvaluativeActivity } from "../types/grading.types";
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
      return;
    }
    store.setSelectedTss(tss);
    store.setLoading(true);
    try {
      const sectionId = tss.subject_offering_section;
      if (!sectionId) return;
      const [activities, enrollments] = await Promise.all([
        gradingService.fetchActivities(tss.id),
        gradingService.fetchEnrollments(sectionId),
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
      if (!activity) return;
      store.setSelectedActivity(activity);
      store.setLoading(true);
      try {
        const existing = await gradingService.fetchExistingNotes(
          activityId,
          isConnected,
        );
        const roster = gradingService.buildRoster(store.enrollments, existing);
        store.setRoster(roster);
      } finally {
        store.setLoading(false);
      }
    },
    [isConnected, store.activities, store.enrollments],
  );

  const save = useCallback(async () => {
    const tss = store.selectedTss;
    const activity = store.selectedActivity;
    if (!tss || !activity) return;

    store.setSaving(true);
    try {
      await gradingService.saveNotes(
        store.roster,
        activity.id,
        tss.id,
        isConnected,
      );
      store.setRoster(store.roster.map((r) => ({ ...r, isDirty: false })));
    } finally {
      store.setSaving(false);
    }
  }, [store.selectedTss, store.selectedActivity, store.roster, isConnected]);

  return { ...store, loadOptions, selectTss, selectActivity, save };
}

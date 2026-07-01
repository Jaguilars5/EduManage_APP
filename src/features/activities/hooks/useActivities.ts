import { useCallback } from "react";
import { useActivitiesStore } from "../store/activities.store";
import { activitiesService } from "../services/activities.service";
import { useAuthStore } from "../../auth/store/auth.store";
import type { TeacherSubjectSection } from "../../../shared/types/attendance.types";

export const useActivities = () => {
  const store = useActivitiesStore();
  const user = useAuthStore((s) => s.user);

  const loadOptions = useCallback(async () => {
    if (!user) return;
    store.setLoading(true);
    try {
      const [tss, types] = await Promise.all([
        activitiesService.fetchTssOptions(user.id),
        activitiesService.fetchActivityTypes(),
      ]);
      store.setTssOptions(tss);
      store.setActivityTypes(types);
      const firstTss = tss[0] ?? null;
      if (firstTss) {
        store.setSelectedTss(firstTss);
        const activities = await activitiesService.list(firstTss.id);
        store.setActivities(activities);
      }
    } finally {
      store.setLoading(false);
    }
  }, [user]);

  const loadActivities = useCallback(async (tssId: number) => {
    store.setLoading(true);
    try {
      const activities = await activitiesService.list(tssId);
      store.setActivities(activities);
    } finally {
      store.setLoading(false);
    }
  }, []);

  const selectTss = useCallback(async (tss: TeacherSubjectSection) => {
    store.setSelectedTss(tss);
    const activities = await activitiesService.list(tss.id);
    store.setActivities(activities);
  }, []);

  const loadForSubject = useCallback(async (tss: TeacherSubjectSection) => {
    store.setSelectedTss(tss);
    store.setLoading(true);
    try {
      const [activities, types] = await Promise.all([
        activitiesService.list(tss.id),
        activitiesService.fetchActivityTypes(),
      ]);
      store.setActivities(activities);
      store.setActivityTypes(types);
    } finally {
      store.setLoading(false);
    }
  }, []);

  return { ...store, loadOptions, loadActivities, selectTss, loadForSubject };
};

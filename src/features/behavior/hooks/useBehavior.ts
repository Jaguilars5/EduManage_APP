import { useCallback } from "react";
import { useBehaviorStore } from "../store/behavior.store";
import { behaviorService } from "../services/behavior.service";
import { useAuthStore } from "../../auth/store/auth.store";
import { useSessionStore } from "../../../shared/store/session.store";
import { useNetworkStore } from "../../../shared/services/network.service";
import type { CreateConductIncidentPayload } from "../types/behavior.types";
import type { TeacherSubjectSection } from "../../../shared/types/attendance.types";

export const useBehavior = () => {
  const store = useBehaviorStore();
  const user = useAuthStore((s) => s.user);
  const isConnected = useNetworkStore((s) => s.isConnected);

  const loadOptions = useCallback(async () => {
    if (!user) return;
    store.setLoading(true);
    try {
      const session = useSessionStore.getState();
      const subject = session.selectedSubject;

      const [types, severities] = await Promise.all([
        behaviorService.fetchIncidentTypes(),
        behaviorService.fetchSeverities(),
      ]);
      store.setIncidentTypes(types);
      store.setSeverities(severities);
      store.setAcademicPeriods(session.academicPeriods);

      if (session.currentPeriod) {
        store.setSelectedPeriod(session.currentPeriod);
      }

      if (subject) {
        store.setTssOptions([subject]);
        store.setSelectedTss(subject);
        const sectionId = subject.subject_offering_section;
        if (sectionId) {
          const enrollments = await behaviorService.fetchEnrollments(sectionId);
          store.setEnrollments(enrollments);
        }
      }
    } finally {
      store.setLoading(false);
    }
  }, [user]);

  const loadIncidents = useCallback(async () => {
    store.setLoading(true);
    try {
      const incidents = await behaviorService.fetchIncidents(isConnected);
      store.setIncidents(incidents);
    } finally {
      store.setLoading(false);
    }
  }, [isConnected]);

  const createIncident = useCallback(
    async (payload: CreateConductIncidentPayload) => {
      store.setSaving(true);
      try {
        const incident = await behaviorService.createIncident(
          payload,
          isConnected,
        );
        store.addIncident(incident);
        return incident;
      } finally {
        store.setSaving(false);
      }
    },
    [isConnected],
  );

  const loadEnrollmentsForTss = useCallback(
    async (tss: TeacherSubjectSection) => {
      const sectionId = tss.subject_offering_section;
      if (!sectionId) return;
      store.setSelectedTss(tss);
      const enrollments = await behaviorService.fetchEnrollments(sectionId);
      store.setEnrollments(enrollments);
    },
    [],
  );

  return {
    ...store,
    loadOptions,
    loadIncidents,
    createIncident,
    loadEnrollmentsForTss,
  };
};

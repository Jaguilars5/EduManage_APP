import { behaviorApi } from "./behavior.api";
import { behaviorRepo } from "./behavior.repository";
import { enrollmentsRepo } from "../../../shared/database/repositories/enrollments.repo";
import type {
  TeacherSubjectSection,
  Enrollment,
  AcademicPeriod,
} from "../../../shared/types/attendance.types";
import type {
  ConductIncidentT,
  IncidentTypeT,
  SeverityT,
  CreateConductIncidentPayload,
} from "../types/behavior.types";

export const behaviorService = {
  async fetchIncidents(isOnline: boolean): Promise<ConductIncidentT[]> {
    if (isOnline) {
      const incidents = await behaviorApi.fetchIncidents();
      await behaviorRepo.cacheIncidents(incidents);

      const pending = await behaviorRepo.getLocalPending();
      const pendingUuids = new Set(pending.map((p) => p.uuid));
      const merged = [
        ...incidents.filter((i) => !pendingUuids.has(i.uuid)),
        ...pending,
      ];
      return merged.sort((a, b) =>
        b.incident_date.localeCompare(a.incident_date),
      );
    }

    return behaviorRepo.getAllIncidents();
  },

  async createIncident(
    payload: CreateConductIncidentPayload,
    isOnline: boolean,
  ): Promise<ConductIncidentT> {
    return behaviorRepo.createIncident(payload, isOnline);
  },

  async fetchIncidentTypes(): Promise<IncidentTypeT[]> {
    return behaviorApi.fetchIncidentTypes();
  },

  async fetchSeverities(): Promise<SeverityT[]> {
    return behaviorApi.fetchSeverities();
  },

  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    return behaviorApi.fetchTssOptions(userId);
  },

  async fetchEnrollments(sectionId: number, isOnline: boolean): Promise<Enrollment[]> {
    if (isOnline) {
      const items = await behaviorApi.fetchEnrollments(sectionId);
      await enrollmentsRepo.cacheAll(items);
      return items;
    }
    return enrollmentsRepo.getBySection(sectionId);
  },

  async fetchAcademicPeriods(): Promise<AcademicPeriod[]> {
    return behaviorApi.fetchAcademicPeriods();
  },
};

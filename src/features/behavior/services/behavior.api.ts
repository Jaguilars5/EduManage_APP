import apiClient from "../../../shared/services/api.client";
import { tssApi } from "../../../shared/api/teacherSubjectSections.api";
import { periodsApi } from "../../../shared/api/academicPeriods.api";
import { enrollmentsApi } from "../../../shared/api/enrollments.api";
import { DEFAULT_PAGE_SIZE } from "../../../constants/index";
import type { ResponseApi, PaginatedData } from "../../../shared/types/api.types";
import type {
  TeacherSubjectSection,
  Enrollment,
  AcademicPeriod,
} from "../../../shared/types/attendance.types";
import type { ConductIncidentT, IncidentTypeT, SeverityT } from "../types/behavior.types";

export const behaviorApi = {
  async fetchIncidents(): Promise<ConductIncidentT[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<ConductIncidentT>>
    >(`/api/behavior/conduct-incidents/?page_size=${DEFAULT_PAGE_SIZE}`);
    return data.data?.results ?? [];
  },

  async fetchIncidentTypes(): Promise<IncidentTypeT[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<IncidentTypeT>>
    >(`/api/behavior/incident-types/?page_size=${DEFAULT_PAGE_SIZE}`);
    return data.data?.results ?? [];
  },

  async fetchSeverities(): Promise<SeverityT[]> {
    const { data } = await apiClient.get<ResponseApi<PaginatedData<SeverityT>>>(
      `/api/behavior/severities/?page_size=${DEFAULT_PAGE_SIZE}`,
    );
    return data.data?.results ?? [];
  },

  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    return tssApi.fetchActive(userId);
  },

  async fetchEnrollments(sectionId: number): Promise<Enrollment[]> {
    return enrollmentsApi.fetchBySection(sectionId);
  },

  async fetchAcademicPeriods(): Promise<AcademicPeriod[]> {
    return periodsApi.fetchAll();
  },
};

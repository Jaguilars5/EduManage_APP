import apiClient from "../../../shared/services/api.client";
import type {
  ResponseApi,
  PaginatedData,
} from "../../../shared/types/api.types";
import type {
  EvaluativeActivityT,
  ActivityTypeT,
} from "../types/activities.types";
import type { TeacherSubjectSection } from "../../../shared/types/attendance.types";

export const activitiesService = {
  async list(tssId?: number): Promise<EvaluativeActivityT[]> {
    const params = new URLSearchParams({ page_size: "100" });
    if (tssId) params.append("teacher_subject_section", String(tssId));
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<EvaluativeActivityT>>
    >(`/api/grading/evaluative-activities/?${params.toString()}`);
    return data.data?.results ?? [];
  },

  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<TeacherSubjectSection>>
    >(`/api/academic/teacher-subject-sections/?user=${userId}&is_active=true`);
    return data.data?.results ?? [];
  },

  async fetchActivityTypes(): Promise<ActivityTypeT[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<ActivityTypeT>>
    >("/api/grading/activity-types/?page_size=100");
    return data.data?.results ?? [];
  },
};

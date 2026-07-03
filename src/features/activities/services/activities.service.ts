import apiClient from "../../../shared/services/api.client";
import { tssApi } from "../../../shared/api/teacherSubjectSections.api";
import { DEFAULT_PAGE_SIZE } from "../../../constants/index";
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
    const params = new URLSearchParams({ page_size: String(DEFAULT_PAGE_SIZE) });
    if (tssId) params.append("teacher_subject_section", String(tssId));
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<EvaluativeActivityT>>
    >(`/api/grading/evaluative-activities/?${params.toString()}`);
    return data.data?.results ?? [];
  },

  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    return tssApi.fetchActive(userId);
  },

  async fetchActivityTypes(): Promise<ActivityTypeT[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<ActivityTypeT>>
    >(`/api/grading/activity-types/?page_size=${DEFAULT_PAGE_SIZE}`);
    return data.data?.results ?? [];
  },
};

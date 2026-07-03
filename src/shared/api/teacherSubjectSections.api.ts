import apiClient from "../services/api.client";
import type { ResponseApi, PaginatedData } from "../types/api.types";
import type { TeacherSubjectSection } from "../types/attendance.types";

export const tssApi = {
  async fetchActive(userId: number): Promise<TeacherSubjectSection[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<TeacherSubjectSection>>
    >(`/api/academic/teacher-subject-sections/?user=${userId}&is_active=true`);
    return data.data?.results ?? [];
  },
};

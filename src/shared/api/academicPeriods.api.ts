import apiClient from "../services/api.client";
import type { ResponseApi, PaginatedData } from "../types/api.types";
import type { AcademicPeriod } from "../types/attendance.types";

export const periodsApi = {
  async fetchAll(): Promise<AcademicPeriod[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<AcademicPeriod>>
    >("/api/academic/academic-periods/");
    return data.data?.results ?? [];
  },
};

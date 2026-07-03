import apiClient from "../services/api.client";
import type { ResponseApi } from "../types/api.types";
import type { Enrollment } from "../types/attendance.types";

export const enrollmentsApi = {
  async fetchBySection(sectionId: number): Promise<Enrollment[]> {
    const { data } = await apiClient.get<ResponseApi<Enrollment[]>>(
      `/api/students/enrollments/by-section/?section_id=${sectionId}&status=ACT`,
    );
    return data.data ?? [];
  },
};

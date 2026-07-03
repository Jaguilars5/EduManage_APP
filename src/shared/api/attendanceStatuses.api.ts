import apiClient from "../services/api.client";
import type { ResponseApi, PaginatedData } from "../types/api.types";
import type { AttendanceStatus, AbsenceType } from "../types/attendance.types";

export const attendanceStatusesApi = {
  async fetchStatuses(): Promise<AttendanceStatus[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<AttendanceStatus>>
    >("/api/attendance/attendance-statuses/");
    return data.data?.results ?? [];
  },

  async fetchAbsenceTypes(): Promise<AbsenceType[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<AbsenceType>>
    >("/api/attendance/absence-types/");
    return data.data?.results ?? [];
  },
};

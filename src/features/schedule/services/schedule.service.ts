import apiClient from "../../../shared/services/api.client";
import type { ResponseApi } from "../../../shared/types/api.types";
import type { ScheduleEntryT } from "../types/schedule.types";

interface RawScheduleEntry {
  id: number;
  day_of_week: number;
  day_of_week_name: string;
  start_time: string;
  end_time: string;
  subject_offering_name: string;
  section_name: string;
}

export const scheduleService = {
  async getSchedule(): Promise<ScheduleEntryT[]> {
    const { data } = await apiClient.get<ResponseApi<RawScheduleEntry[]>>(
      "/api/academic/class-schedules/my-schedule/",
    );
    const items = Array.isArray(data.data) ? data.data : [];
    return items.map((entry) => ({
      id: entry.id,
      dayOfWeek: entry.day_of_week,
      dayName: entry.day_of_week_name,
      startTime: entry.start_time,
      endTime: entry.end_time,
      subjectOfferingName: entry.subject_offering_name,
      sectionName: entry.section_name,
    }));
  },
};

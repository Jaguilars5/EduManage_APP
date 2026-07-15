import { tssApi } from "../api/teacherSubjectSections.api";
import { periodsApi } from "../api/academicPeriods.api";
import { tssRepo } from "../database/repositories/teacherSubjectSections.repo";
import { periodsRepo } from "../database/repositories/academicPeriods.repo";
import type {
  TeacherSubjectSection,
  AcademicPeriod,
} from "../types/attendance.types";

export const sessionService = {
  async fetchSubjects(
    userId: number,
    isOnline: boolean,
  ): Promise<TeacherSubjectSection[]> {
    if (isOnline) {
      const items = await tssApi.fetchActive(userId);
      await tssRepo.cache(items);
      return items;
    }

    return tssRepo.getAllActive(userId);
  },

  async fetchAcademicPeriods(isOnline: boolean): Promise<AcademicPeriod[]> {
    if (isOnline) {
      const items = await periodsApi.fetchAll();
      await periodsRepo.cache(items);
      return items;
    }

    return periodsRepo.getAll();
  },
};

export function resolveCurrentPeriod(
  periods: AcademicPeriod[],
): AcademicPeriod | null {
  const today = new Date().toISOString().split("T")[0];
  const active = periods.filter((p) => p.is_active);
  const pool = active.length > 0 ? active : periods;

  return pool.find((p) => p.start_date <= today && p.end_date >= today) ?? null;
}

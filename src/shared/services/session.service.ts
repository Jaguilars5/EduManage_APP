import { tssApi } from "../api/teacherSubjectSections.api";
import { periodsApi } from "../api/academicPeriods.api";
import { enrollmentsApi } from "../api/enrollments.api";
import { tssRepo } from "../database/repositories/teacherSubjectSections.repo";
import { periodsRepo } from "../database/repositories/academicPeriods.repo";
import { enrollmentsRepo } from "../database/repositories/enrollments.repo";
import type {
  TeacherSubjectSection,
  AcademicPeriod,
  Enrollment,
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

  async fetchAllEnrollments(
    subjects: TeacherSubjectSection[],
  ): Promise<Enrollment[]> {
    const sectionIds = [
      ...new Set(
        subjects
          .map((s) => s.subject_offering_section)
          .filter((id): id is number => id != null),
      ),
    ];
    if (sectionIds.length === 0) return [];

    const results = await Promise.all(
      sectionIds.map((sid) => enrollmentsApi.fetchBySection(sid)),
    );
    const all = results.flat();
    await enrollmentsRepo.cacheAll(all);
    return all;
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

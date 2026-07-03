import apiClient from "./api.client";
import { getDb } from "../database/database";
import type { ResponseApi, PaginatedData } from "../types/api.types";
import type {
  TeacherSubjectSection,
  AcademicPeriod,
} from "../types/attendance.types";

export const sessionService = {
  async fetchSubjects(
    userId: number,
    isOnline: boolean,
  ): Promise<TeacherSubjectSection[]> {
    const db = getDb();

    if (isOnline) {
      const { data } = await apiClient.get<
        ResponseApi<PaginatedData<TeacherSubjectSection>>
      >(
        `/api/academic/teacher-subject-sections/?user=${userId}&is_active=true`,
      );

      const items = data.data?.results ?? [];

      for (const item of items) {
        await db.runAsync(
          `INSERT OR REPLACE INTO teacher_subject_sections
            (id, user_id, subject_offering_id, subject_offering_name, subject_offering_section, subject_offering_section_name, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          item.id,
          item.user,
          item.subject_offering,
          item.subject_offering_name,
          item.subject_offering_section,
          item.subject_offering_section_name,
          item.is_active ? 1 : 0,
        );
      }

      return items;
    }

    const rows = (await db.getAllAsync(
      "SELECT * FROM teacher_subject_sections WHERE is_active = 1",
    )) as Array<{
      id: number;
      user_id: number;
      subject_offering_id: number;
      subject_offering_name: string;
      subject_offering_section: number | null;
      subject_offering_section_name: string | null;
      is_active: number;
    }>;

    return rows.map((t) => ({
      id: t.id,
      user: t.user_id,
      subject_offering: t.subject_offering_id,
      user_name: "",
      subject_offering_name: t.subject_offering_name,
      subject_offering_section: t.subject_offering_section,
      subject_offering_section_name: t.subject_offering_section_name,
      is_active: !!t.is_active,
    }));
  },

  async fetchAcademicPeriods(isOnline: boolean): Promise<AcademicPeriod[]> {
    const db = getDb();

    if (isOnline) {
      const { data } = await apiClient.get<
        ResponseApi<PaginatedData<AcademicPeriod>>
      >("/api/academic/academic-periods/");

      const items = data.data?.results ?? [];

      for (const item of items) {
        await db.runAsync(
          `INSERT OR REPLACE INTO academic_periods
            (id, code, name, start_date, end_date, year_weight, is_active, grades_locked)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          item.id,
          item.code,
          item.name,
          item.start_date,
          item.end_date,
          item.year_weight,
          item.is_active ? 1 : 0,
          item.grades_locked ? 1 : 0,
        );
      }

      return items;
    }

    const rows = (await db.getAllAsync(
      "SELECT * FROM academic_periods",
    )) as Array<{
      id: number;
      code: string;
      name: string;
      start_date: string;
      end_date: string;
      year_weight: number;
      is_active: number;
      grades_locked?: number;
    }>;

    return rows.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      start_date: p.start_date,
      end_date: p.end_date,
      year_weight: p.year_weight,
      is_active: !!p.is_active,
      grades_locked: !!p.grades_locked,
    }));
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

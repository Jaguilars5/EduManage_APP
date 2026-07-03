import { getDb } from "../database";
import type { AcademicPeriod } from "../../types/attendance.types";

export const periodsRepo = {
  async cache(items: AcademicPeriod[]): Promise<void> {
    const db = getDb();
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
  },

  async getAll(): Promise<AcademicPeriod[]> {
    const db = getDb();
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

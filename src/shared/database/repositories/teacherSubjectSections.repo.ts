import { getDb } from "../database";
import type { TeacherSubjectSection } from "../../types/attendance.types";

export const tssRepo = {
  async cache(items: TeacherSubjectSection[]): Promise<void> {
    const db = getDb();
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
  },

  async getAllActive(userId?: number): Promise<TeacherSubjectSection[]> {
    const db = getDb();
    const rows = userId
      ? ((await db.getAllAsync(
          "SELECT * FROM teacher_subject_sections WHERE is_active = 1 AND user_id = ?",
          userId,
        )) as Array<{
          id: number;
          user_id: number;
          subject_offering_id: number;
          subject_offering_name: string;
          subject_offering_section: number | null;
          subject_offering_section_name: string | null;
          is_active: number;
        }>)
      : ((await db.getAllAsync(
          "SELECT * FROM teacher_subject_sections WHERE is_active = 1",
        )) as Array<{
          id: number;
          user_id: number;
          subject_offering_id: number;
          subject_offering_name: string;
          subject_offering_section: number | null;
          subject_offering_section_name: string | null;
          is_active: number;
        }>);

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
};

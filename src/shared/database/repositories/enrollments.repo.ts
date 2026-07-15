import { getDb } from "../database";
import type { Enrollment } from "../../types/attendance.types";

export const enrollmentsRepo = {
  async cacheAll(items: Enrollment[]): Promise<void> {
    const db = getDb();
    for (const item of items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO enrollments
          (id, student_id, student_name, section_id, section_name, enrollment_status, uuid, sync_version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        item.id,
        item.student,
        item.student_name,
        item.section,
        item.section_name,
        item.enrollment_status,
        item.uuid,
        item.sync_version,
      );
    }
  },

  async getBySection(sectionId: number): Promise<Enrollment[]> {
    const db = getDb();
    const rows = await db.getAllAsync<{
      id: number;
      student_id: number;
      student_name: string;
      section_id: number;
      section_name: string;
      enrollment_status: string;
      uuid: string;
      sync_version: number;
    }>(
      "SELECT * FROM enrollments WHERE section_id = ? AND enrollment_status = 'ACT' ORDER BY student_name",
      sectionId,
    );

    return rows.map((r) => ({
      id: r.id,
      student: r.student_id,
      student_name: r.student_name,
      section: r.section_id,
      section_name: r.section_name,
      enrollment_status: r.enrollment_status,
      uuid: r.uuid,
      sync_version: r.sync_version,
    }));
  },

  async clearBySection(sectionId: number): Promise<void> {
    const db = getDb();
    await db.runAsync("DELETE FROM enrollments WHERE section_id = ?", sectionId);
  },
};

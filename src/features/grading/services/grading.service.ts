import apiClient from "../../../shared/services/api.client";
import { getDb } from "../../../shared/database/database";
import { generateUUID } from "../../../shared/utils/crypto";
import { gradingReplicateService } from "./gradingReplicate.service";
import type {
  ResponseApi,
  PaginatedData,
} from "../../../shared/types/api.types";
import type {
  TeacherSubjectSection,
  Enrollment,
} from "../../../shared/types/attendance.types";
import type {
  GradingRosterEntry,
  EvaluativeActivity,
} from "../types/grading.types";

interface RawStudentNote {
  id: number;
  uuid: string;
  enrollment: number;
  enrollment_name: string;
  evaluative_activity: number;
  evaluative_activity_title: string;
  grading_mode: string;
  numeric_score: string | null;
  teacher_observation: string;
  sync_version: number;
  sync_status: string;
}

export const gradingService = {
  async fetchTssOptions(userId: number): Promise<TeacherSubjectSection[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<TeacherSubjectSection>>
    >(`/api/academic/teacher-subject-sections/?user=${userId}&is_active=true`);
    return data.data?.results ?? [];
  },

  async fetchEnrollments(sectionId: number): Promise<Enrollment[]> {
    const { data } = await apiClient.get<ResponseApi<Enrollment[]>>(
      `/api/students/enrollments/by-section/?section_id=${sectionId}&status=ACT`,
    );
    return data.data ?? [];
  },

  async fetchActivities(tssId: number): Promise<EvaluativeActivity[]> {
    const { data } = await apiClient.get<
      ResponseApi<PaginatedData<EvaluativeActivity>>
    >(
      `/api/grading/evaluative-activities/?teacher_subject_section=${tssId}&page_size=100`,
    );
    const items = data.data?.results ?? [];
    const db = getDb();

    for (const item of items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO evaluative_activities_cache
          (id, title, max_score, due_date, teacher_subject_section_id, synced_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))`,
        item.id,
        item.title,
        item.max_score ?? null,
        item.due_date ?? null,
        tssId,
      );
    }

    return items;
  },

  async fetchExistingNotes(
    activityId: number,
    isOnline: boolean,
  ): Promise<GradingRosterEntry[]> {
    const db = getDb();

    if (isOnline) {
      const { data } = await apiClient.get<
        ResponseApi<PaginatedData<RawStudentNote>>
      >(
        `/api/grading/student-notes/?evaluative_activity=${activityId}&page_size=100`,
      );
      const rows = data.data?.results ?? [];

      for (const n of rows) {
        const local = await db.getFirstAsync<{ sync_status: string }>(
          "SELECT sync_status FROM student_notes WHERE uuid = ?",
          n.uuid,
        );
        if (local?.sync_status === "pending") continue;

        await db.runAsync(
          `INSERT OR REPLACE INTO student_notes
            (uuid, id, enrollment_id, evaluative_activity_id, numeric_score,
             teacher_observation, sync_version, sync_status, device_origin, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'synced', 'server', datetime('now'))`,
          n.uuid,
          n.id,
          n.enrollment,
          n.evaluative_activity,
          n.numeric_score,
          n.teacher_observation,
          n.sync_version,
        );
      }

      return rows.map((n) => ({
        enrollmentId: n.enrollment,
        studentName: n.enrollment_name,
        noteId: n.id,
        noteUuid: n.uuid,
        numericScore: n.numeric_score ? Number(n.numeric_score) : null,
        observation: n.teacher_observation ?? "",
        syncVersion: n.sync_version,
        isDirty: false,
      }));
    }

    const rows = await db.getAllAsync<{
      uuid: string;
      id: number | null;
      enrollment_id: number;
      numeric_score: number | null;
      teacher_observation: string;
      sync_version: number;
      sync_status: string;
    }>(
      `SELECT uuid, id, enrollment_id, numeric_score,
              COALESCE(teacher_observation, '') as teacher_observation,
              sync_version, sync_status
       FROM student_notes WHERE evaluative_activity_id = ?`,
      activityId,
    );

    return rows.map((r) => ({
      enrollmentId: r.enrollment_id,
      studentName: "",
      noteId: r.id ?? undefined,
      noteUuid: r.uuid,
      numericScore: r.numeric_score ?? null,
      observation: r.teacher_observation,
      syncVersion: r.sync_version,
      isDirty: r.sync_status === "pending",
    }));
  },

  buildRoster(
    enrollments: Enrollment[],
    existingNotes: GradingRosterEntry[],
  ): GradingRosterEntry[] {
    const notesMap = new Map(existingNotes.map((n) => [n.enrollmentId, n]));
    return enrollments.map((enr) => {
      const existing = notesMap.get(enr.id);
      return {
        enrollmentId: enr.id,
        studentName: enr.student_name,
        noteId: existing?.noteId,
        noteUuid: existing?.noteUuid ?? generateUUID(),
        numericScore: existing?.numericScore ?? null,
        observation: existing?.observation ?? "",
        syncVersion: existing?.syncVersion ?? 0,
        isDirty: false,
      };
    });
  },

  async saveNotes(
    records: GradingRosterEntry[],
    activityId: number,
    _tssId: number,
    isOnline: boolean,
  ): Promise<void> {
    const db = getDb();
    const changed = records.filter((r) => r.isDirty);

    if (changed.length === 0) return;

    for (const record of changed) {
      const baseRev = record.syncVersion;
      await db.runAsync(
        `INSERT OR REPLACE INTO student_notes
          (uuid, id, enrollment_id, evaluative_activity_id, numeric_score,
           teacher_observation, grading_mode, sync_version, sync_status, device_origin, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'NUMERIC', ?, 'pending', 'mobile', datetime('now'))`,
        record.noteUuid,
        record.noteId ?? null,
        record.enrollmentId,
        activityId,
        record.numericScore,
        record.observation,
        baseRev,
      );
    }

    if (isOnline) {
      await gradingReplicateService.pushDirtyDocuments();
    }
  },
};

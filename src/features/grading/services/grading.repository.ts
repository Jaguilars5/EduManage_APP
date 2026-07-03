import { getDb } from "../../../shared/database/database";
import { generateUUID } from "../../../shared/utils/crypto";
import { gradingReplicateService } from "./gradingReplicate.service";
import {
  buildGradingContextFromResponse,
  cacheGradingContext,
  resolveOfflineGradingContext,
} from "./gradingResolveContext";
import type { Enrollment } from "../../../shared/types/attendance.types";
import type {
  GradingRosterEntry,
  EvaluativeActivity,
  GradingContextT,
  RosterWithContextT,
} from "../types/grading.types";

function mapNoteToRosterEntry(n: {
  id: number;
  uuid: string;
  enrollment: number;
  enrollment_name: string;
  numeric_score: string | null;
  teacher_observation: string;
  sync_version: number;
}): GradingRosterEntry {
  const score = n.numeric_score ? Number(n.numeric_score) : null;
  const observation = n.teacher_observation ?? "";
  return {
    enrollmentId: n.enrollment,
    studentName: n.enrollment_name,
    noteId: n.id,
    noteUuid: n.uuid,
    numericScore: score,
    originalNumericScore: score,
    observation,
    originalObservation: observation,
    syncVersion: n.sync_version,
    isDirty: false,
  };
}

function mapTakeByActivityStudent(student: {
  enrollment_id: number;
  student_name: string;
  note?: {
    id: number;
    uuid: string;
    numeric_score: number | null;
    teacher_observation: string;
    sync_version?: number;
  } | null;
}): GradingRosterEntry {
  const score = student.note?.numeric_score ?? null;
  const observation = student.note?.teacher_observation ?? "";
  return {
    enrollmentId: student.enrollment_id,
    studentName: student.student_name,
    noteId: student.note?.id,
    noteUuid: student.note?.uuid ?? generateUUID(),
    numericScore: score,
    originalNumericScore: score,
    observation,
    originalObservation: observation,
    syncVersion: student.note?.sync_version ?? 0,
    isDirty: false,
  };
}

export const gradingRepo = {
  async cacheActivities(items: EvaluativeActivity[], tssId: number): Promise<void> {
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
  },

  async buildRosterFromOnline(
    payload: {
      evaluative_activity: { id: number; title: string; max_score: string; due_date?: string };
      academic_period?: { id: number; name: string; start_date: string; end_date: string; grades_locked: boolean };
      students: {
        enrollment_id: number;
        student_id: number;
        student_name: string;
        note?: { id: number; uuid: string; numeric_score: number | null; teacher_observation: string; sync_version?: number } | null;
      }[];
    },
    enrollments: Enrollment[],
    activityId: number,
  ): Promise<RosterWithContextT> {
    const gradingContext = buildGradingContextFromResponse(
      payload.evaluative_activity,
      payload.academic_period!,
    );

    await cacheGradingContext(activityId, payload.academic_period!);

    const notesByEnrollment = new Map(
      (payload.students ?? []).map((s) => [s.enrollment_id, s]),
    );

    const roster: GradingRosterEntry[] = enrollments.map((enr) => {
      const student = notesByEnrollment.get(enr.id);
      if (student) {
        const entry = mapTakeByActivityStudent(student);
        return { ...entry, studentName: enr.student_name };
      }
      return {
        enrollmentId: enr.id,
        studentName: enr.student_name,
        noteUuid: generateUUID(),
        numericScore: null,
        originalNumericScore: null,
        observation: "",
        originalObservation: "",
        syncVersion: 0,
        isDirty: false,
      };
    });

    await this.syncNotesToLocal(roster, activityId);

    const maxScore = payload.evaluative_activity.max_score
      ? Number(payload.evaluative_activity.max_score)
      : null;

    return { roster, gradingContext, maxScore };
  },

  async buildRosterFromOffline(
    activity: EvaluativeActivity,
    enrollments: Enrollment[],
    activityId: number,
  ): Promise<RosterWithContextT> {
    const gradingContext = await resolveOfflineGradingContext(activity);
    const existingNotes = await this.fetchExistingNotesOffline(activityId);
    const roster = this.buildRoster(enrollments, existingNotes);
    const maxScore = activity.max_score ? Number(activity.max_score) : null;
    return { roster, gradingContext, maxScore };
  },

  async syncNotesToLocal(
    roster: GradingRosterEntry[],
    activityId: number,
  ): Promise<void> {
    const db = getDb();
    for (const record of roster) {
      if (record.noteId == null) continue;
      const local = await db.getFirstAsync<{ sync_status: string }>(
        "SELECT sync_status FROM student_notes WHERE uuid = ?",
        record.noteUuid,
      );
      if (local?.sync_status === "pending") continue;

      await db.runAsync(
        `INSERT OR REPLACE INTO student_notes
          (uuid, id, enrollment_id, evaluative_activity_id, numeric_score,
           teacher_observation, sync_version, sync_status, device_origin, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'synced', 'server', datetime('now'))`,
        record.noteUuid,
        record.noteId,
        record.enrollmentId,
        activityId,
        record.numericScore,
        record.observation,
        record.syncVersion,
      );
    }
  },

  async fetchExistingNotesOffline(
    activityId: number,
  ): Promise<GradingRosterEntry[]> {
    const db = getDb();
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
      originalNumericScore: r.numeric_score ?? null,
      observation: r.teacher_observation,
      originalObservation: r.teacher_observation,
      syncVersion: r.sync_version,
      isDirty: r.sync_status === "pending",
    }));
  },

  async syncNotesFromApi(
    rows: {
      id: number;
      uuid: string;
      enrollment: number;
      enrollment_name: string;
      evaluative_activity: number;
      numeric_score: string | null;
      teacher_observation: string;
      sync_version: number;
    }[],
  ): Promise<GradingRosterEntry[]> {
    const db = getDb();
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
    return rows.map(mapNoteToRosterEntry);
  },

  buildRoster(
    enrollments: Enrollment[],
    existingNotes: GradingRosterEntry[],
  ): GradingRosterEntry[] {
    const notesMap = new Map(existingNotes.map((n) => [n.enrollmentId, n]));
    return enrollments.map((enr) => {
      const existing = notesMap.get(enr.id);
      const score = existing?.numericScore ?? null;
      const observation = existing?.observation ?? "";
      return {
        enrollmentId: enr.id,
        studentName: enr.student_name,
        noteId: existing?.noteId,
        noteUuid: existing?.noteUuid ?? generateUUID(),
        numericScore: score,
        originalNumericScore: existing?.originalNumericScore ?? score,
        observation,
        originalObservation: existing?.originalObservation ?? observation,
        syncVersion: existing?.syncVersion ?? 0,
        isDirty: false,
      };
    });
  },

  async saveNotes(
    records: GradingRosterEntry[],
    activityId: number,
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

  async updateCachedDueDate(activityId: number, dueDate: string): Promise<void> {
    const db = getDb();
    await db.runAsync(
      `UPDATE evaluative_activities_cache SET due_date = ? WHERE id = ?`,
      dueDate,
      activityId,
    );
  },
};

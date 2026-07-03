import apiClient from "../../../shared/services/api.client";
import { getDb } from "../../../shared/database/database";
import { generateUUID } from "../../../shared/utils/crypto";
import { gradingReplicateService } from "./gradingReplicate.service";
import {
  buildGradingContextFromResponse,
  cacheGradingContext,
  resolveOfflineGradingContext,
} from "./grading.resolve-context";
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
  TakeByActivityResponseT,
  RosterWithContextT,
  GradingContextT,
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

const TAKE_BY_ACTIVITY_URL = "/api/grading/student-notes/take-by-activity/";

function mapNoteToRosterEntry(n: RawStudentNote): GradingRosterEntry {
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

function mapTakeByActivityStudent(
  student: TakeByActivityResponseT["students"][number],
): GradingRosterEntry {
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

  async fetchRosterWithContext(
    activityId: number,
    tssId: number,
    activity: EvaluativeActivity,
    enrollments: Enrollment[],
    isOnline: boolean,
  ): Promise<RosterWithContextT> {
    if (isOnline) {
      const { data } = await apiClient.get<
        ResponseApi<TakeByActivityResponseT>
      >(TAKE_BY_ACTIVITY_URL, {
        params: {
          evaluative_activity_id: activityId,
          teacher_subject_section_id: tssId,
        },
      });

      const payload = data.data;
      if (!payload?.academic_period || !payload.evaluative_activity?.due_date) {
        throw new Error(
          "No se pudo determinar el período académico de la actividad.",
        );
      }

      const gradingContext = buildGradingContextFromResponse(
        payload.evaluative_activity,
        payload.academic_period,
      );

      await cacheGradingContext(activityId, payload.academic_period);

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
    }

    const gradingContext = await resolveOfflineGradingContext(activity);
    const existingNotes = await this.fetchExistingNotes(activityId, false);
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

      return rows.map(mapNoteToRosterEntry);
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
      originalNumericScore: r.numeric_score ?? null,
      observation: r.teacher_observation,
      originalObservation: r.teacher_observation,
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

  async extendDueDate(
    gradingContext: GradingContextT,
    dueDate: string,
    reason: string,
  ): Promise<void> {
    await apiClient.patch(
      `/api/grading/evaluative-activities/${gradingContext.activityId}/`,
      {
        due_date: dueDate,
        due_date_change_reason: reason,
      },
    );

    const db = getDb();
    await db.runAsync(
      `UPDATE evaluative_activities_cache SET due_date = ? WHERE id = ?`,
      dueDate,
      gradingContext.activityId,
    );
  },
};

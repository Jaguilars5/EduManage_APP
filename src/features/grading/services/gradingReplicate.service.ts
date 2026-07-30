import apiClient from "../../../shared/services/api.client";
import { getDb } from "../../../shared/database/database";
import { SYNC_BATCH_SIZE } from "../../../constants/index";
import type { ResponseApi } from "../../../shared/types/api.types";
import { applyReplicateDocument } from "../../sync/utils/replicatePull";

type ReplicatePushResult = {
  uuid: string;
  status: "APPLIED" | "CONFLICT" | "REJECTED";
  rev?: number;
  message?: string;
  document?: {
    id: number;
    uuid: string;
    sync_version: number;
    enrollment: number;
    evaluative_activity: number;
    numeric_score: string | null;
    teacher_observation: string;
    grading_mode: string;
  };
};

type ReplicatePushResponse = {
  results: ReplicatePushResult[];
  applied: number;
  conflicts: number;
};

type DirtyNoteRow = {
  uuid: string;
  id: number | null;
  enrollment_id: number;
  evaluative_activity_id: number;
  numeric_score: number | null;
  teacher_observation: string;
  grading_mode: string;
  sync_version: number;
};

async function applyServerDocument(result: ReplicatePushResult): Promise<void> {
  if (!result.document) return;
  const doc = result.document;
  const db = getDb();
  await db.runAsync(
    `UPDATE student_notes SET
      id = ?, enrollment_id = ?, evaluative_activity_id = ?,
      numeric_score = ?, teacher_observation = ?, grading_mode = ?,
      sync_version = ?, sync_status = 'synced', updated_at = datetime('now')
     WHERE uuid = ?`,
    doc.id,
    doc.enrollment,
    doc.evaluative_activity,
    doc.numeric_score != null ? Number(doc.numeric_score) : null,
    doc.teacher_observation ?? "",
    doc.grading_mode ?? "NUMERIC",
    doc.sync_version,
    result.uuid,
  );
}

export const gradingReplicateService = {
  async pushDirtyDocuments(): Promise<number> {
    const db = getDb();
    const rows = await db.getAllAsync<DirtyNoteRow>(
      `SELECT uuid, id, enrollment_id, evaluative_activity_id,
              numeric_score,
              COALESCE(teacher_observation, '') as teacher_observation,
              COALESCE(grading_mode, 'NUMERIC') as grading_mode,
              sync_version
       FROM student_notes
       WHERE sync_status = 'pending'
       ORDER BY updated_at ASC
       LIMIT ?`,
      SYNC_BATCH_SIZE,
    );

    if (rows.length === 0) return 0;

    const documents = rows.map((row) => ({
      uuid: row.uuid,
      base_rev: row.sync_version,
      enrollment_id: row.enrollment_id,
      evaluative_activity_id: row.evaluative_activity_id,
      numeric_score: row.numeric_score,
      teacher_observation: row.teacher_observation,
      grading_mode: row.grading_mode,
      device_origin: "mobile",
    }));

    let results: ReplicatePushResult[];
    try {
      const response = await apiClient.post<ResponseApi<ReplicatePushResponse>>(
        "/api/grading/student-notes/replicate/push/",
        { documents },
      );
      results = response.data?.data?.results ?? [];
    } catch (err) {
      console.warn("Push dirty student notes failed:", err);
      return 0;
    }

    let applied = 0;
    for (const result of results) {
      if (result.status === "APPLIED" || result.status === "CONFLICT") {
        if (result.status === "APPLIED") applied += 1;
        await applyServerDocument(result);
      }
    }

    return applied;
  },

  async countDirty(): Promise<number> {
    const db = getDb();
    const row = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM student_notes WHERE sync_status = 'pending'",
    );
    return row?.count ?? 0;
  },

  async pullChanges(since: string): Promise<number> {
    const db = getDb();
    const activities = await db.getAllAsync<{ id: number }>(
      `SELECT DISTINCT evaluative_activity_id AS id
       FROM student_notes
       WHERE evaluative_activity_id IS NOT NULL
       UNION
       SELECT DISTINCT id FROM evaluative_activities_cache`,
    );

    let applied = 0;
    for (const { id } of activities) {
      try {
        const params = new URLSearchParams({
          since,
          evaluative_activity_id: String(id),
        });
        const response = await apiClient.get<
          ResponseApi<{ results: Record<string, unknown>[] }>
        >(`/api/grading/student-notes/replicate/changes/?${params.toString()}`);

        const results = response.data?.data?.results ?? [];
        for (const doc of results) {
          if (await applyReplicateDocument("student_note", doc)) {
            applied += 1;
          }
        }
      } catch (err) {
        console.warn("Pull changes for grading activity failed:", err);
      }
    }
    return applied;
  },
};

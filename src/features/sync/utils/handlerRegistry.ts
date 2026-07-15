type Db = any;

function num(v: unknown): number | null {
  return v === null || v === undefined ? null : Number(v);
}

function sq(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return String(v);
  const s = String(v);
  return `'${s.replace(/'/g, "''")}'`;
}

export interface SyncHandler {
  sourceTable: string;
  dbTable: string;
  handleDelete(db: Db, recordUuid: string): Promise<void>;
  handleUpsert(
    db: Db,
    recordUuid: string,
    payload: Record<string, unknown>,
  ): Promise<void>;
}

export type SqlBatch = { sql: string }[];

const attendanceHandler: SyncHandler = {
  sourceTable: "attendance",
  dbTable: "attendance",
  async handleDelete(db, recordUuid) {
    await db.runAsync("DELETE FROM attendance WHERE uuid = ?", recordUuid);
  },
  async handleUpsert(db, recordUuid, p) {
    await db.runAsync(
      `INSERT OR REPLACE INTO attendance
        (uuid, enrollment_id, teacher_subject_section_id, academic_period_id,
         attendance_status_id, absence_type_id, attendance_date, observation,
         sync_version, sync_status, device_origin, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 'server', datetime('now'))`,
      recordUuid,
      num(p.enrollment_id ?? p.enrollment),
      num(p.teacher_subject_section_id ?? p.teacher_subject_section),
      num(p.academic_period_id ?? p.academic_period),
      num(p.attendance_status_id ?? p.attendance_status),
      num(p.absence_type_id ?? p.absence_type),
      (p.attendance_date as string) ?? null,
      (p.observation as string) ?? "",
      num(p.sync_version) ?? 1,
    );
  },
};

const conductIncidentHandler: SyncHandler = {
  sourceTable: "conduct_incident",
  dbTable: "conduct_incidents",
  async handleDelete(db, recordUuid) {
    await db.runAsync(
      "DELETE FROM conduct_incidents WHERE uuid = ?",
      recordUuid,
    );
  },
  async handleUpsert(db, recordUuid, p) {
    await db.runAsync(
      `INSERT OR REPLACE INTO conduct_incidents
        (uuid, id, enrollment_id, incident_type_id, severity_id,
         academic_period_id, incident_date, description, actions_taken,
         family_notified, sync_version, sync_status, device_origin, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 'server', datetime('now'))`,
      recordUuid,
      num(p.id),
      num(p.enrollment_id ?? p.enrollment),
      num(p.incident_type_id ?? p.incident_type),
      num(p.severity_id ?? p.severity),
      num(p.academic_period_id ?? p.academic_period),
      (p.incident_date as string) ?? null,
      (p.description as string) ?? "",
      (p.actions_taken as string) ?? "",
      p.family_notified ? 1 : 0,
      num(p.sync_version) ?? 1,
    );
  },
};

const studentNoteHandler: SyncHandler = {
  sourceTable: "student_note",
  dbTable: "student_notes",
  async handleDelete(db, recordUuid) {
    await db.runAsync("DELETE FROM student_notes WHERE uuid = ?", recordUuid);
  },
  async handleUpsert(db, recordUuid, p) {
    await db.runAsync(
      `INSERT OR REPLACE INTO student_notes
        (uuid, id, enrollment_id, evaluative_activity_id, numeric_score,
         teacher_observation, grading_mode, sync_version, sync_status, device_origin, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'synced', 'server', datetime('now'))`,
      recordUuid,
      num(p.id),
      num(p.enrollment_id ?? p.enrollment),
      num(p.evaluative_activity_id ?? p.evaluative_activity),
      num(p.numeric_score),
      (p.teacher_observation as string) ?? "",
      (p.grading_mode as string) ?? "NUMERIC",
      num(p.sync_version) ?? 1,
    );
  },
};

const enrollmentHandler: SyncHandler = {
  sourceTable: "enrollment",
  dbTable: "enrollments",
  async handleDelete(_db, _recordUuid) {},
  async handleUpsert(db, recordUuid, p) {
    await db.runAsync(
      `INSERT OR REPLACE INTO enrollments
        (id, student_id, section_id, student_name, section_name, enrollment_status, uuid, sync_version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      num(p.id),
      num(p.student),
      num(p.section),
      String(p.student_name ?? ""),
      String(p.section_name ?? ""),
      String(p.enrollment_status ?? "ACT"),
      recordUuid,
      num(p.sync_version) ?? 0,
    );
  },
};

const handlers: SyncHandler[] = [
  attendanceHandler,
  conductIncidentHandler,
  studentNoteHandler,
  enrollmentHandler,
];

const handlerMap = new Map<string, SyncHandler>();

for (const h of handlers) {
  handlerMap.set(h.sourceTable, h);
  if (h.sourceTable === "attendance") {
    handlerMap.set("attendances", h);
  }
}

export function getHandler(sourceTable: string): SyncHandler | undefined {
  return handlerMap.get(sourceTable);
}

export function getDbTable(sourceTable: string): string | undefined {
  return handlerMap.get(sourceTable)?.dbTable;
}

export function getAllSourceTables(): string[] {
  return Array.from(handlerMap.keys()).filter((k) => k !== "attendances");
}

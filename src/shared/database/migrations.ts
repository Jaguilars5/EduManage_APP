export const MIGRATIONS = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS teacher_subject_sections (
        id INTEGER PRIMARY KEY,
        user_id INTEGER,
        subject_offering_id INTEGER,
        subject_name TEXT,
        section_name TEXT,
        section_id INTEGER,
        is_active INTEGER DEFAULT 1
      )`,
      `CREATE TABLE IF NOT EXISTS enrollments (
        id INTEGER PRIMARY KEY,
        student_id INTEGER,
        section_id INTEGER,
        student_names TEXT,
        student_last_names TEXT,
        enrollment_status TEXT DEFAULT 'ACT',
        uuid TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS attendance (
        uuid TEXT PRIMARY KEY,
        enrollment_id INTEGER,
        teacher_subject_section_id INTEGER,
        academic_period_id INTEGER,
        attendance_status_id INTEGER,
        absence_type_id INTEGER,
        attendance_date TEXT,
        observation TEXT,
        sync_version INTEGER DEFAULT 1,
        sync_status TEXT DEFAULT 'pending',
        device_origin TEXT DEFAULT 'mobile',
        created_at TEXT,
        updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS attendance_statuses (
        id INTEGER PRIMARY KEY,
        code TEXT,
        name TEXT,
        is_active INTEGER DEFAULT 1
      )`,
      `CREATE TABLE IF NOT EXISTS absence_types (
        id INTEGER PRIMARY KEY,
        code TEXT,
        name TEXT,
        is_active INTEGER DEFAULT 1
      )`,
      `CREATE TABLE IF NOT EXISTS academic_periods (
        id INTEGER PRIMARY KEY,
        code TEXT,
        name TEXT,
        start_date TEXT,
        end_date TEXT,
        year_weight REAL,
        is_active INTEGER DEFAULT 1
      )`,
      `CREATE TABLE IF NOT EXISTS sync_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        idempotency_key TEXT UNIQUE,
        source_table TEXT NOT NULL,
        operation TEXT NOT NULL,
        record_uuid TEXT NOT NULL,
        payload TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        attempts INTEGER DEFAULT 0,
        last_error TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )`,
      `CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date)`,
      `CREATE INDEX IF NOT EXISTS idx_attendance_tss_date ON attendance(teacher_subject_section_id, attendance_date)`,
      `CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON sync_queue(status)`,
      `CREATE INDEX IF NOT EXISTS idx_sync_queue_source ON sync_queue(source_table)`,
    ],
  },
  {
    version: 2,
    statements: [
      `DROP TABLE IF EXISTS teacher_subject_sections`,
      `CREATE TABLE IF NOT EXISTS teacher_subject_sections (
        id INTEGER PRIMARY KEY,
        user_id INTEGER,
        subject_offering_id INTEGER,
        subject_offering_name TEXT,
        subject_offering_section INTEGER,
        subject_offering_section_name TEXT,
        is_active INTEGER DEFAULT 1
      )`,
      `DROP TABLE IF EXISTS enrollments`,
      `CREATE TABLE IF NOT EXISTS enrollments (
        id INTEGER PRIMARY KEY,
        student_id INTEGER,
        student_name TEXT,
        section_id INTEGER,
        section_name TEXT,
        enrollment_status TEXT DEFAULT 'ACT',
        uuid TEXT,
        sync_version INTEGER DEFAULT 0
      )`,
      `ALTER TABLE attendance ADD COLUMN id INTEGER`,
    ],
  },
  {
    version: 3,
    statements: [
      `CREATE TABLE IF NOT EXISTS conduct_incidents (
        uuid TEXT PRIMARY KEY,
        id INTEGER,
        enrollment_id INTEGER,
        incident_type_id INTEGER,
        severity_id INTEGER,
        academic_period_id INTEGER,
        incident_date TEXT,
        description TEXT,
        actions_taken TEXT,
        family_notified INTEGER DEFAULT 0,
        sync_version INTEGER DEFAULT 1,
        sync_status TEXT DEFAULT 'pending',
        device_origin TEXT DEFAULT 'mobile',
        created_at TEXT,
        updated_at TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_conduct_incidents_date ON conduct_incidents(incident_date)`,
    ],
  },
  {
    version: 4,
    statements: [
      `CREATE TABLE IF NOT EXISTS student_notes (
        uuid TEXT PRIMARY KEY,
        id INTEGER,
        enrollment_id INTEGER,
        evaluative_activity_id INTEGER,
        numeric_score REAL,
        teacher_observation TEXT,
        grading_mode TEXT DEFAULT 'NUMERIC',
        sync_version INTEGER DEFAULT 1,
        sync_status TEXT DEFAULT 'pending',
        device_origin TEXT DEFAULT 'mobile',
        created_at TEXT,
        updated_at TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_student_notes_activity ON student_notes(evaluative_activity_id)`,
    ],
  },
  {
    version: 5,
    statements: [
      `CREATE TABLE IF NOT EXISTS evaluative_activities_cache (
        id INTEGER PRIMARY KEY,
        title TEXT,
        max_score REAL,
        due_date TEXT,
        block_component_name TEXT,
        activity_type_id INTEGER,
        teacher_subject_section_id INTEGER,
        is_active INTEGER DEFAULT 1,
        synced_at TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_eval_act_cache_tss ON evaluative_activities_cache(teacher_subject_section_id)`,
    ],
  },
  {
    version: 6,
    statements: [
      `CREATE TABLE IF NOT EXISTS class_schedules (
        id INTEGER PRIMARY KEY,
        teacher_subject_section_id INTEGER,
        day_of_week INTEGER,
        start_time TEXT,
        end_time TEXT,
        is_active INTEGER DEFAULT 1
      )`,
      `CREATE INDEX IF NOT EXISTS idx_class_schedules_tss ON class_schedules(teacher_subject_section_id)`,
    ],
  },
  {
    version: 7,
    statements: [
      `CREATE TABLE IF NOT EXISTS sync_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 8,
    statements: [`ALTER TABLE attendance ADD COLUMN class_schedule_id INTEGER`],
  },
  {
    version: 9,
    statements: [
      `ALTER TABLE academic_periods ADD COLUMN grades_locked INTEGER DEFAULT 0`,
      `ALTER TABLE evaluative_activities_cache ADD COLUMN period_id INTEGER`,
      `ALTER TABLE evaluative_activities_cache ADD COLUMN period_name TEXT`,
      `ALTER TABLE evaluative_activities_cache ADD COLUMN period_start_date TEXT`,
      `ALTER TABLE evaluative_activities_cache ADD COLUMN period_end_date TEXT`,
      `ALTER TABLE evaluative_activities_cache ADD COLUMN grades_locked INTEGER DEFAULT 0`,
    ],
  },
];

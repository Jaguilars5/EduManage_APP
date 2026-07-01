export interface StudentNoteT {
  id: number;
  uuid: string;
  enrollment: number;
  enrollment_name: string;
  evaluative_activity: number;
  evaluative_activity_title: string;
  grading_mode: string;
  numeric_score: number | null;
  teacher_observation: string;
  sync_version: number;
  sync_status: string;
}

export interface EvaluativeActivity {
  id: number;
  title: string;
  max_score: number;
  due_date: string;
  block_component_name: string;
  activity_type: number | null;
  teacher_subject_section: number;
  is_active: boolean;
}

export interface GradingRosterEntry {
  enrollmentId: number;
  studentName: string;
  noteId?: number;
  noteUuid: string;
  numericScore: number | null;
  observation: string;
  syncVersion: number;
  isDirty: boolean;
}

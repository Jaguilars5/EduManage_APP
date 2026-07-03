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
  originalNumericScore: number | null;
  observation: string;
  originalObservation: string;
  syncVersion: number;
  isDirty: boolean;
}

export interface GradingContextT {
  activityId: number;
  activityTitle: string;
  dueDate: string;
  periodId: number;
  periodName: string;
  periodStartDate: string;
  periodEndDate: string;
  gradesLocked: boolean;
}

export interface TakeByActivityNoteT {
  id: number;
  uuid: string;
  numeric_score: number | null;
  teacher_observation: string;
  sync_version?: number;
}

export interface TakeByActivityStudentT {
  enrollment_id: number;
  student_id: number;
  student_name: string;
  note: TakeByActivityNoteT | null;
}

export interface TakeByActivityResponseT {
  evaluative_activity: {
    id: number;
    title: string;
    max_score: string;
    due_date?: string;
  };
  academic_period?: {
    id: number;
    name: string;
    start_date: string;
    end_date: string;
    grades_locked: boolean;
  };
  students: TakeByActivityStudentT[];
}

export interface RosterWithContextT {
  roster: GradingRosterEntry[];
  gradingContext: GradingContextT;
  maxScore: number | null;
}

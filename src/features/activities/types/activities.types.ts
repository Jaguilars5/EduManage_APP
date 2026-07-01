export interface EvaluativeActivityT {
  id: number;
  block_component: number;
  block_component_name: string;
  teacher_subject_section: number;
  teacher_subject_section_name: string;
  title: string;
  activity_type: number | null;
  max_score: string;
  due_date: string;
  internal_weight: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityTypeT {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

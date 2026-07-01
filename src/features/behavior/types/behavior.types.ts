export interface ConductIncidentT {
  id: number;
  incident_type: number;
  incident_type_name: string;
  severity: number;
  severity_name: string;
  academic_period: number;
  academic_period_name: string;
  enrollment: number;
  enrollment_name: string;
  incident_date: string;
  description: string;
  actions_taken: string;
  family_notified: boolean;
  uuid: string;
  sync_version: number;
  sync_status: string | null;
}

export interface IncidentTypeT {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

export interface SeverityT {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

export interface CreateConductIncidentPayload {
  incident_type: number;
  severity: number;
  academic_period: number;
  enrollment: number;
  incident_date: string;
  description?: string;
  actions_taken?: string;
  family_notified?: boolean;
}

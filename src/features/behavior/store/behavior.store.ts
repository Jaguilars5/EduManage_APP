import { create } from "zustand";
import type {
  ConductIncidentT,
  IncidentTypeT,
  SeverityT,
} from "../types/behavior.types";
import type {
  TeacherSubjectSection,
  Enrollment,
  AcademicPeriod,
} from "../../../shared/types/attendance.types";

interface BehaviorState {
  incidents: ConductIncidentT[];
  incidentTypes: IncidentTypeT[];
  severities: SeverityT[];
  tssOptions: TeacherSubjectSection[];
  selectedTss: TeacherSubjectSection | null;
  enrollments: Enrollment[];
  academicPeriods: AcademicPeriod[];
  selectedPeriod: AcademicPeriod | null;
  isLoading: boolean;
  isSaving: boolean;

  setIncidents: (incidents: ConductIncidentT[]) => void;
  addIncident: (incident: ConductIncidentT) => void;
  setIncidentTypes: (types: IncidentTypeT[]) => void;
  setSeverities: (severities: SeverityT[]) => void;
  setTssOptions: (options: TeacherSubjectSection[]) => void;
  setSelectedTss: (tss: TeacherSubjectSection | null) => void;
  setEnrollments: (enrollments: Enrollment[]) => void;
  setAcademicPeriods: (periods: AcademicPeriod[]) => void;
  setSelectedPeriod: (period: AcademicPeriod | null) => void;
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
}

export const useBehaviorStore = create<BehaviorState>((set) => ({
  incidents: [],
  incidentTypes: [],
  severities: [],
  tssOptions: [],
  selectedTss: null,
  enrollments: [],
  academicPeriods: [],
  selectedPeriod: null,
  isLoading: false,
  isSaving: false,

  setIncidents: (incidents) => set({ incidents }),
  addIncident: (incident) =>
    set((s) => ({ incidents: [incident, ...s.incidents] })),
  setIncidentTypes: (types) => set({ incidentTypes: types }),
  setSeverities: (severities) => set({ severities }),
  setTssOptions: (options) => set({ tssOptions: options }),
  setSelectedTss: (tss) => set({ selectedTss: tss }),
  setEnrollments: (enrollments) => set({ enrollments }),
  setAcademicPeriods: (periods) => set({ academicPeriods: periods }),
  setSelectedPeriod: (period) => set({ selectedPeriod: period }),
  setLoading: (loading) => set({ isLoading: loading }),
  setSaving: (saving) => set({ isSaving: saving }),
}));

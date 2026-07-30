import { create } from "zustand";
import type {
  GradingRosterEntry,
  GradingContextT,
} from "../types/grading.types";
import type {
  TeacherSubjectSection,
  Enrollment,
} from "../../../shared/types/attendance.types";
import type { EvaluativeActivity } from "../types/grading.types";

interface GradingState {
  tssOptions: TeacherSubjectSection[];
  selectedTss: TeacherSubjectSection | null;
  activities: EvaluativeActivity[];
  selectedActivity: EvaluativeActivity | null;
  enrollments: Enrollment[];
  roster: GradingRosterEntry[];
  gradingContext: GradingContextT | null;
  maxScore: number | null;
  isLoading: boolean;
  isSaving: boolean;

  setTssOptions: (options: TeacherSubjectSection[]) => void;
  setSelectedTss: (tss: TeacherSubjectSection | null) => void;
  setActivities: (activities: EvaluativeActivity[]) => void;
  setSelectedActivity: (activity: EvaluativeActivity | null) => void;
  setEnrollments: (enrollments: Enrollment[]) => void;
  setRoster: (roster: GradingRosterEntry[]) => void;
  setGradingContext: (context: GradingContextT | null) => void;
  setMaxScore: (maxScore: number | null) => void;
  updateRosterEntry: (
    enrollmentId: number,
    entry: Partial<GradingRosterEntry>,
  ) => void;
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  reset: () => void;
}

const initialState = {
  tssOptions: [],
  selectedTss: null,
  activities: [],
  selectedActivity: null,
  enrollments: [],
  roster: [],
  gradingContext: null,
  maxScore: null,
  isLoading: false,
  isSaving: false,
};

export const useGradingStore = create<GradingState>((set) => ({
  ...initialState,

  setTssOptions: (options) => set({ tssOptions: options }),
  setSelectedTss: (tss) => set({ selectedTss: tss }),
  setActivities: (activities) => set({ activities }),
  setSelectedActivity: (activity) => set({ selectedActivity: activity }),
  setEnrollments: (enrollments) => set({ enrollments }),
  setRoster: (roster) => set({ roster }),
  setGradingContext: (context) => set({ gradingContext: context }),
  setMaxScore: (maxScore) => set({ maxScore }),
  updateRosterEntry: (enrollmentId, entry) =>
    set((state) => ({
      roster: state.roster.map((r) => {
        if (r.enrollmentId !== enrollmentId) return r;
        const current = { ...r, ...entry };
        const changed =
          entry.numericScore !== undefined && entry.numericScore !== r.originalNumericScore ||
          entry.observation !== undefined && entry.observation !== r.originalObservation;
        return { ...current, isDirty: changed };
      }),
    })),
  setLoading: (loading) => set({ isLoading: loading }),
  setSaving: (saving) => set({ isSaving: saving }),
  reset: () => set(initialState),
}));

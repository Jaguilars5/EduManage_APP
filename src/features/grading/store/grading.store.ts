import { create } from "zustand";
import type { GradingRosterEntry } from "../types/grading.types";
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
  isLoading: boolean;
  isSaving: boolean;

  setTssOptions: (options: TeacherSubjectSection[]) => void;
  setSelectedTss: (tss: TeacherSubjectSection | null) => void;
  setActivities: (activities: EvaluativeActivity[]) => void;
  setSelectedActivity: (activity: EvaluativeActivity | null) => void;
  setEnrollments: (enrollments: Enrollment[]) => void;
  setRoster: (roster: GradingRosterEntry[]) => void;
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
  updateRosterEntry: (enrollmentId, entry) =>
    set((state) => ({
      roster: state.roster.map((r) =>
        r.enrollmentId === enrollmentId ? { ...r, ...entry, isDirty: true } : r,
      ),
    })),
  setLoading: (loading) => set({ isLoading: loading }),
  setSaving: (saving) => set({ isSaving: saving }),
  reset: () => set(initialState),
}));

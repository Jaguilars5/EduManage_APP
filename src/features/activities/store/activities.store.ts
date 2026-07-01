import { create } from "zustand";
import type { EvaluativeActivityT, ActivityTypeT } from "../types/activities.types";
import type { TeacherSubjectSection } from "../../../shared/types/attendance.types";

interface ActivitiesState {
  activities: EvaluativeActivityT[];
  activityTypes: ActivityTypeT[];
  tssOptions: TeacherSubjectSection[];
  selectedTss: TeacherSubjectSection | null;
  isLoading: boolean;

  setActivities: (activities: EvaluativeActivityT[]) => void;
  setActivityTypes: (types: ActivityTypeT[]) => void;
  setTssOptions: (options: TeacherSubjectSection[]) => void;
  setSelectedTss: (tss: TeacherSubjectSection | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useActivitiesStore = create<ActivitiesState>((set) => ({
  activities: [],
  activityTypes: [],
  tssOptions: [],
  selectedTss: null,
  isLoading: false,

  setActivities: (activities) => set({ activities }),
  setActivityTypes: (types) => set({ activityTypes: types }),
  setTssOptions: (options) => set({ tssOptions: options }),
  setSelectedTss: (tss) => set({ selectedTss: tss }),
  setLoading: (loading) => set({ isLoading: loading }),
}));

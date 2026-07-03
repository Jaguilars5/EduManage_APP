import { create } from "zustand";
import type {
  TeacherSubjectSection,
  AcademicPeriod,
} from "../types/attendance.types";
import {
  sessionService,
  resolveCurrentPeriod,
} from "../services/session.service";

interface SessionState {
  subjects: TeacherSubjectSection[];
  selectedSubject: TeacherSubjectSection | null;
  academicPeriods: AcademicPeriod[];
  currentPeriod: AcademicPeriod | null;
  isLoading: boolean;
  loaded: boolean;
  error: string | null;

  loadSession: (userId: number, isConnected: boolean) => Promise<void>;
  selectSubject: (subject: TeacherSubjectSection) => void;
  clearSubject: () => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  subjects: [],
  selectedSubject: null,
  academicPeriods: [],
  currentPeriod: null,
  isLoading: false,
  loaded: false,
  error: null,

  loadSession: async (userId: number, isConnected: boolean) => {
    set({ isLoading: true, error: null });
    try {
      const [subjects, periods] = await Promise.all([
        sessionService.fetchSubjects(userId, isConnected),
        sessionService.fetchAcademicPeriods(isConnected),
      ]);

      const currentPeriod = resolveCurrentPeriod(periods);

      set({
        subjects,
        academicPeriods: periods,
        currentPeriod,
        loaded: true,
      });
    } catch (err) {
      set({
        error:
          err instanceof Error
            ? err.message
            : "No se pudieron cargar las materias",
      });
    } finally {
      set({ isLoading: false });
    }
  },

  selectSubject: (subject) => set({ selectedSubject: subject }),
  clearSubject: () => set({ selectedSubject: null }),
}));

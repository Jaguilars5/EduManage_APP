import { create } from "zustand";
import type { ScheduleEntryT } from "../types/schedule.types";

interface ScheduleState {
  entries: ScheduleEntryT[];
  selectedDay: number;
  isLoading: boolean;
  error: string | null;

  setEntries: (entries: ScheduleEntryT[]) => void;
  setSelectedDay: (day: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useScheduleStore = create<ScheduleState>((set) => ({
  entries: [],
  selectedDay: new Date().getDay() || 1,
  isLoading: false,
  error: null,

  setEntries: (entries) => set({ entries }),
  setSelectedDay: (day) => set({ selectedDay: day }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));

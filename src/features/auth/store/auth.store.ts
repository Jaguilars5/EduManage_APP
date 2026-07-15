import { create } from "zustand";
import { UserT } from "../../../shared/types/api.types";

interface AuthState {
  user: UserT | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  initialSyncDone: boolean;
  setUser: (user: UserT) => void;
  setInitializing: (value: boolean) => void;
  setInitialSyncDone: (value: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: true,
  initialSyncDone: false,
  setUser: (user) =>
    set({ user, isAuthenticated: true, isInitializing: false }),
  setInitializing: (value) => set({ isInitializing: value }),
  setInitialSyncDone: (value) => set({ initialSyncDone: value }),
  logout: () => set({ user: null, isAuthenticated: false, initialSyncDone: false }),
}));

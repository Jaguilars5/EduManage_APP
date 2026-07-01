import { create } from "zustand";
import { UserT } from "../../../shared/types/api.types";

interface AuthState {
  user: UserT | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  setUser: (user: UserT) => void;
  setInitializing: (value: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: true,
  setUser: (user) =>
    set({ user, isAuthenticated: true, isInitializing: false }),
  setInitializing: (value) => set({ isInitializing: value }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));

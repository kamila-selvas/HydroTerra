import { create } from 'zustand';
import type { UserProfile, UserRole } from '@/shared/types/domain.types';

interface AuthStoreState {
  /** Estado de sesión exclusivamente en memoria RAM (sin tokens ni contraseñas en localStorage) */
  user: UserProfile | null;
  isAuthenticated: boolean;
  sessionExpired: boolean;
  setSession: (user: UserProfile) => void;
  clearSession: () => void;
  markSessionExpired: () => void;
  hasRole: (allowedRoles: UserRole[]) => boolean;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  sessionExpired: false,

  setSession: (user) =>
    set({
      user,
      isAuthenticated: true,
      sessionExpired: false,
    }),

  clearSession: () =>
    set({
      user: null,
      isAuthenticated: false,
      sessionExpired: false,
    }),

  markSessionExpired: () =>
    set({
      user: null,
      isAuthenticated: false,
      sessionExpired: true,
    }),

  hasRole: (allowedRoles) => {
    const current = get().user;
    if (!current) return false;
    return allowedRoles.includes(current.role);
  },
}));

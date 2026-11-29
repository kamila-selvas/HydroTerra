import { create } from 'zustand';
import type { MapBaseLayerKey } from '@/shared/types/domain.types';

export interface ToastItem {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

interface UiStoreState {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  activeParcelId: string | null;
  mapBaseLayer: MapBaseLayerKey;
  toasts: ToastItem[];
  toggleSidebarCollapsed: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setActiveParcelId: (id: string | null) => void;
  setMapBaseLayer: (layer: MapBaseLayerKey) => void;
  addToast: (message: string, variant?: ToastItem['variant']) => void;
  removeToast: (id: string) => void;
  resetUiOnLogout: () => void;
}

export const useUiStore = create<UiStoreState>((set) => ({
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  activeParcelId: null,
  mapBaseLayer: 'satellite',
  toasts: [],

  toggleSidebarCollapsed: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  setActiveParcelId: (id) => set({ activeParcelId: id }),
  setMapBaseLayer: (layer) => set({ mapBaseLayer: layer }),

  addToast: (message, variant = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts, { id, message, variant }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3800);
  },

  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  resetUiOnLogout: () =>
    set({
      mobileSidebarOpen: false,
      activeParcelId: null,
    }),
}));

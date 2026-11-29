import { create } from 'zustand'

interface AppState {
  parcelaActivaId: string | null
  escenarioActivoId: string | null
  setParcelaActiva: (id: string | null) => void
  setEscenarioActivo: (id: string | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  parcelaActivaId: null,
  escenarioActivoId: null,
  setParcelaActiva: (id) => set({ parcelaActivaId: id }),
  setEscenarioActivo: (id) => set({ escenarioActivoId: id }),
}))

import { create } from 'zustand'

interface AppState {
  activeParcel: string
  parcelaActivaId: string | null
  escenarioActivoId: string | null
  setActiveParcel: (id: string) => void
  setParcelaActiva: (id: string | null) => void
  setEscenarioActivo: (id: string | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  activeParcel: 'par-001',
  parcelaActivaId: 'par-001',
  escenarioActivoId: null,
  setActiveParcel: (id) => set({ activeParcel: id, parcelaActivaId: id }),
  setParcelaActiva: (id) =>
    set({ parcelaActivaId: id, activeParcel: id ?? 'par-001' }),
  setEscenarioActivo: (id) => set({ escenarioActivoId: id }),
}))

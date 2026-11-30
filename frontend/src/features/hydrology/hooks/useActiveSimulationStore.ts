import { create } from 'zustand';

interface ActiveSimulationState {
  activeSimulationId: string | null;
  setActiveSimulationId: (id: string | null) => void;
}

/**
 * Sincroniza la simulación hidrológica activa entre `/simulacion` y `/mapas-hidrologicos`
 * sin modificar el store global de Dev 1.
 */
export const useActiveSimulationStore = create<ActiveSimulationState>((set) => ({
  activeSimulationId: null,
  setActiveSimulationId: (id) => set({ activeSimulationId: id }),
}));

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSimulationsHistory, runHydrologySimulation } from '../services/hydrologyService';
import type { SimulationRecord, SimulationRequestPayload } from '../types';

export const HYDROLOGY_QUERY_KEYS = {
  all: ['hydrology'] as const,
  history: (parcelaId?: string) => ['hydrology', 'simulations', parcelaId ?? 'all'] as const,
};

export function useSimulationsHistory(parcelaId?: string) {
  return useQuery({
    queryKey: HYDROLOGY_QUERY_KEYS.history(parcelaId),
    queryFn: () => getSimulationsHistory(parcelaId),
    staleTime: 2 * 60 * 1000,
  });
}

export function useRunSimulation() {
  const queryClient = useQueryClient();

  return useMutation<SimulationRecord, Error, SimulationRequestPayload>({
    mutationFn: runHydrologySimulation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: HYDROLOGY_QUERY_KEYS.all });
    },
  });
}

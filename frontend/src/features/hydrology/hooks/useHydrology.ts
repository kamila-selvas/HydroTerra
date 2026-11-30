import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getRiskMaps,
  getSimulationsHistory,
  getThematicLayers,
  runHydrologySimulation,
} from '../services/hydrologyService';
import type {
  RiskType,
  SimulationRecord,
  SimulationRequestPayload,
  ThematicVariable,
} from '../types';

export const HYDROLOGY_QUERY_KEYS = {
  all: ['hydrology'] as const,
  history: (parcelaId?: string) => ['hydrology', 'simulations', parcelaId ?? 'all'] as const,
  thematicLayers: (parcelaId: string, variable: ThematicVariable, simulacionId?: string | null) =>
    ['hydrology', 'layers', parcelaId, variable, simulacionId ?? 'latest'] as const,
  riskMaps: (parcelaId: string, tipo: RiskType, simulacionId?: string | null) =>
    ['hydrology', 'risk', parcelaId, tipo, simulacionId ?? 'latest'] as const,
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

export function useThematicLayers(
  parcelaId: string | null,
  variable: ThematicVariable,
  simulacionId?: string | null,
) {
  return useQuery({
    queryKey: HYDROLOGY_QUERY_KEYS.thematicLayers(parcelaId ?? 'none', variable, simulacionId),
    queryFn: () => getThematicLayers(parcelaId as string, variable, simulacionId),
    enabled: Boolean(parcelaId),
    staleTime: 60 * 1000,
  });
}

export function useRiskMaps(
  parcelaId: string | null,
  tipo: RiskType,
  simulacionId?: string | null,
) {
  return useQuery({
    queryKey: HYDROLOGY_QUERY_KEYS.riskMaps(parcelaId ?? 'none', tipo, simulacionId),
    queryFn: () => getRiskMaps(parcelaId as string, tipo, simulacionId),
    enabled: Boolean(parcelaId),
    staleTime: 60 * 1000,
  });
}

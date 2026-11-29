import { useQuery } from '@tanstack/react-query';
import { terrainService } from '@/features/terrain3d/services/terrainService';

export function useParcelDemQuery(parcelId: string | null) {
  return useQuery({
    queryKey: ['terrain3d', 'dem', parcelId],
    queryFn: () => {
      if (!parcelId) throw new Error('No hay parcela seleccionada.');
      return terrainService.getParcelDem(parcelId);
    },
    enabled: Boolean(parcelId),
    staleTime: 60_000,
  });
}

export function useTopographicAnalysisQuery(parcelId: string | null) {
  return useQuery({
    queryKey: ['terrain3d', 'topographic-analysis', parcelId],
    queryFn: () => {
      if (!parcelId) throw new Error('No hay parcela seleccionada.');
      return terrainService.getTopographicAnalysis(parcelId);
    },
    enabled: Boolean(parcelId),
    staleTime: 60_000,
  });
}

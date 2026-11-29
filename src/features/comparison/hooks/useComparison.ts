import { useQuery } from '@tanstack/react-query'
import { getEscenarios, getComparativa, getResultados } from '../services/comparisonService'

export const comparisonKeys = {
  all: ['comparison'] as const,
  escenarios: () => [...comparisonKeys.all, 'escenarios'] as const,
  comparativa: (ids: string[]) => [...comparisonKeys.all, 'comparativa', ids] as const,
  resultados: (id: string) => [...comparisonKeys.all, 'resultados', id] as const,
}

export function useEscenarios() {
  return useQuery({ queryKey: comparisonKeys.escenarios(), queryFn: getEscenarios })
}

export function useComparativa(ids: string[]) {
  return useQuery({
    queryKey: comparisonKeys.comparativa(ids),
    queryFn: () => getComparativa(ids),
    enabled: ids.length > 0,
  })
}

export function useResultados(escenarioId: string) {
  return useQuery({
    queryKey: comparisonKeys.resultados(escenarioId),
    queryFn: () => getResultados(escenarioId),
    enabled: !!escenarioId,
  })
}

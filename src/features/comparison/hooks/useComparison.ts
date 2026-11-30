import { useQuery } from '@tanstack/react-query'
import {
  getParcelasComparison,
  getEscenariosPorTipo,
  getComparativa,
  getSimulacionesHistorial,
} from '../services/comparisonService'
import type { EscenarioLluvia, TipoComparacion } from '../types'

export const comparisonKeys = {
  all: ['comparison'] as const,
  parcelas: () => [...comparisonKeys.all, 'parcelas'] as const,
  escenarios: (tipo: TipoComparacion) => [...comparisonKeys.all, 'escenarios', tipo] as const,
  comparativa: (parcelaId: string, escenarioIds: string[]) =>
    [...comparisonKeys.all, 'comparativa', parcelaId, escenarioIds] as const,
  historial: () => [...comparisonKeys.all, 'historial'] as const,
}

export function useParcelasComparison() {
  return useQuery({
    queryKey: comparisonKeys.parcelas(),
    queryFn: getParcelasComparison,
  })
}

export function useEscenariosPorTipo(tipo: TipoComparacion) {
  return useQuery({
    queryKey: comparisonKeys.escenarios(tipo),
    queryFn: () => getEscenariosPorTipo(tipo),
  })
}

export function useComparativaData(
  parcelaId: string,
  escenariosSeleccionados: EscenarioLluvia[],
) {
  const ids = escenariosSeleccionados.map((e) => e.id)
  return useQuery({
    queryKey: comparisonKeys.comparativa(parcelaId, ids),
    queryFn: () => getComparativa(parcelaId, escenariosSeleccionados),
    enabled: Boolean(parcelaId) && escenariosSeleccionados.length >= 2,
  })
}

export function useSimulacionesHistorial() {
  return useQuery({
    queryKey: comparisonKeys.historial(),
    queryFn: getSimulacionesHistorial,
  })
}

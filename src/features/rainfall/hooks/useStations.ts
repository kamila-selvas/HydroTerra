import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getEstaciones,
  getEstacion,
  crearEstacion,
  actualizarEstacion,
  desactivarEstacion,
  getParcelas,
  getEventos,
  getRegistros,
  generarPrecipitacionReciente,
  crearEventoLluvia,
  importRainfallEvents,
  getRainfallHistory,
  actualizarEventoLluvia,
  eliminarEventoLluvia,
} from '../services/rainfallService'
import type { EstacionFormData, EventoLluviaFormData } from '../schemas'
import type { ParsedImportRow, RainfallHistoryFilters } from '../types'

// ─── Query keys ───────────────────────────────────────────────────────────────

export const stationKeys = {
  all: ['stations'] as const,
  lists: () => [...stationKeys.all, 'list'] as const,
  detail: (id: string) => [...stationKeys.all, 'detail', id] as const,
  history: (id: string) => [...stationKeys.all, 'history', id] as const,
  parcelas: () => [...stationKeys.all, 'parcelas'] as const,
  eventosAll: () => [...stationKeys.all, 'eventos'] as const,
  eventos: (filtros?: object) => [...stationKeys.eventosAll(), filtros] as const,
  registros: (filtros?: object) => [...stationKeys.all, 'registros', filtros] as const,
}

// ─── Hooks de lectura ─────────────────────────────────────────────────────────

export function useStations() {
  return useQuery({
    queryKey: stationKeys.lists(),
    queryFn: getEstaciones,
  })
}

export function useStation(id: string) {
  return useQuery({
    queryKey: stationKeys.detail(id),
    queryFn: () => getEstacion(id),
    enabled: !!id,
  })
}

/** Historial de precipitación de los últimos N días (cliente, sin red) */
export function useStationHistory(estacionId: string, dias = 14) {
  return useQuery({
    queryKey: stationKeys.history(estacionId),
    queryFn: () =>
      new Promise<ReturnType<typeof generarPrecipitacionReciente>>((r) =>
        setTimeout(() => r(generarPrecipitacionReciente(estacionId, dias)), 300),
      ),
    enabled: !!estacionId,
  })
}

export function useParcelas() {
  return useQuery({
    queryKey: stationKeys.parcelas(),
    queryFn: getParcelas,
  })
}

export function useEventos(filtros?: {
  estacionId?: string
  desde?: string
  hasta?: string
  limit?: number
}) {
  return useQuery({
    queryKey: stationKeys.eventos(filtros),
    queryFn: () => getEventos(filtros),
  })
}

export function useRegistros(filtros?: { estacionId?: string }) {
  return useQuery({
    queryKey: stationKeys.registros(filtros),
    queryFn: () => getRegistros(filtros),
  })
}

// ─── Hooks de mutación ────────────────────────────────────────────────────────

export function useCreateStation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: EstacionFormData) => crearEstacion(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: stationKeys.lists() }),
  })
}

export function useUpdateStation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<EstacionFormData> }) =>
      actualizarEstacion(id, data),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: stationKeys.lists() })
      qc.setQueryData(stationKeys.detail(updated.id), updated)
    },
  })
}

export function useDeactivateStation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => desactivarEstacion(id),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: stationKeys.lists() })
      qc.setQueryData(stationKeys.detail(updated.id), updated)
    },
  })
}

export function useCrearEvento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: EventoLluviaFormData) => crearEventoLluvia(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: stationKeys.eventosAll() }),
  })
}

export function useImportRainfallEvents() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      rows,
      totalProcesadas,
    }: {
      rows: ParsedImportRow[]
      totalProcesadas: number
    }) => importRainfallEvents(rows, totalProcesadas),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: stationKeys.eventosAll() })
      qc.invalidateQueries({ queryKey: stationKeys.all })
    },
  })
}

export function useRainfallHistory(filters: RainfallHistoryFilters) {
  return useQuery({
    queryKey: [...stationKeys.eventosAll(), 'history', filters] as const,
    queryFn: () => getRainfallHistory(filters),
  })
}

export function useUpdateEvento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: EventoLluviaFormData }) =>
      actualizarEventoLluvia(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: stationKeys.eventosAll() }),
  })
}

export function useDeleteEvento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => eliminarEventoLluvia(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: stationKeys.eventosAll() }),
  })
}

// Re-exportar hooks legacy para no romper HistorialPage / RegistroPage
export { useStations as useEstaciones }

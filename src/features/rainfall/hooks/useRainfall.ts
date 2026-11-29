import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getEstaciones,
  getEstacion,
  getEventos,
  getRegistros,
  crearEventoLluvia,
} from '../services/rainfallService'
import type { EventoLluvia } from '../types'

export const rainfallKeys = {
  all: ['rainfall'] as const,
  estaciones: () => [...rainfallKeys.all, 'estaciones'] as const,
  estacion: (id: string) => [...rainfallKeys.estaciones(), id] as const,
  eventos: (filtros?: object) => [...rainfallKeys.all, 'eventos', filtros] as const,
  registros: (filtros?: object) => [...rainfallKeys.all, 'registros', filtros] as const,
}

export function useEstaciones() {
  return useQuery({ queryKey: rainfallKeys.estaciones(), queryFn: getEstaciones })
}

export function useEstacion(id: string) {
  return useQuery({ queryKey: rainfallKeys.estacion(id), queryFn: () => getEstacion(id), enabled: !!id })
}

export function useEventos(filtros?: { estacionId?: string; desde?: string; hasta?: string }) {
  return useQuery({ queryKey: rainfallKeys.eventos(filtros), queryFn: () => getEventos(filtros) })
}

export function useRegistros(filtros?: { estacionId?: string; desde?: string; hasta?: string }) {
  return useQuery({ queryKey: rainfallKeys.registros(filtros), queryFn: () => getRegistros(filtros) })
}

export function useCrearEvento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Omit<EventoLluvia, 'id'>) => crearEventoLluvia(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rainfallKeys.eventos() })
    },
  })
}

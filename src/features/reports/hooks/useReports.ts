import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getReportes, generarReporte } from '../services/reportsService'
import type { ConfigReporte } from '../types'

export const reportsKeys = {
  all: ['reports'] as const,
  lista: () => [...reportsKeys.all, 'lista'] as const,
}

export function useReportes() {
  return useQuery({ queryKey: reportsKeys.lista(), queryFn: getReportes })
}

export function useGenerarReporte() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (config: ConfigReporte) => generarReporte(config),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: reportsKeys.lista() })
    },
  })
}

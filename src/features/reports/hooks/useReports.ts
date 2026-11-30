import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getReportes,
  generarReporte,
  getReportPreviewData,
} from '../services/reportsService'
import type { ConfigReporte } from '../types'

export const reportsKeys = {
  all: ['reports'] as const,
  lista: () => [...reportsKeys.all, 'lista'] as const,
  preview: (
    parcelaId: string,
    fechaInicio: string,
    fechaFin: string,
    escenariosIds: string[],
  ) =>
    [
      ...reportsKeys.all,
      'preview',
      parcelaId,
      fechaInicio,
      fechaFin,
      escenariosIds,
    ] as const,
}

export function useReportes() {
  return useQuery({
    queryKey: reportsKeys.lista(),
    queryFn: getReportes,
  })
}

export function useReportPreview(
  config: Pick<ConfigReporte, 'parcelaId' | 'fechaInicio' | 'fechaFin' | 'escenariosIds'>,
  enabled = true,
) {
  return useQuery({
    queryKey: reportsKeys.preview(
      config.parcelaId,
      config.fechaInicio,
      config.fechaFin,
      config.escenariosIds,
    ),
    queryFn: () => getReportPreviewData(config),
    enabled: enabled && Boolean(config.parcelaId),
  })
}

export function useGenerarReporte() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ config, tamanoKb }: { config: ConfigReporte; tamanoKb?: number }) =>
      generarReporte(config, tamanoKb),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: reportsKeys.lista() })
    },
  })
}

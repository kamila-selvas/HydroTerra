import { useState } from 'react'
import { toast } from 'sonner'
import {
  useStations,
  useParcelas,
  useRainfallHistory,
  useUpdateEvento,
  useDeleteEvento,
} from '../hooks/useStations'
import { HistoryFilters } from '../components/HistoryFilters'
import { HistoryKpis } from '../components/HistoryKpis'
import { HistoryChart } from '../components/HistoryChart'
import { HistoryTable } from '../components/HistoryTable'
import { EditEventoDialog } from '../components/EditEventoDialog'
import { ErrorState } from '@/shared/ui/error-state'
import { Card, CardContent } from '@/shared/ui/card'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { useRole } from '@/shared/hooks/useRole'
import {
  downloadBlob,
  escapeCsvCell,
  formatDateTime,
  getLastYearDateRange,
} from '@/shared/lib/utils'
import type { EventoLluvia, RainfallHistoryFilters } from '../types'
import type { EventoLluviaFormData } from '../schemas'

function getDefaultFilters(): RainfallHistoryFilters {
  const { desde, hasta } = getLastYearDateRange()
  return { desde, hasta, agrupacion: 'mes' }
}

export function HistorialPage() {
  const { canWrite } = useRole()
  const [defaultFilters] = useState<RainfallHistoryFilters>(() => getDefaultFilters())
  const [filters, setFilters] = useState<RainfallHistoryFilters>(defaultFilters)
  const [editingEvento, setEditingEvento] = useState<EventoLluvia | null>(null)
  const [deletingEvento, setDeletingEvento] = useState<EventoLluvia | null>(null)

  const { data: estaciones = [] } = useStations()
  const { data: parcelas = [] } = useParcelas()
  const {
    data: historyData,
    isLoading,
    isError,
    refetch,
  } = useRainfallHistory(filters)

  const updateEvento = useUpdateEvento()
  const deleteEvento = useDeleteEvento()

  const eventos = historyData?.eventos ?? []
  const series = historyData?.series ?? []
  const kpis = historyData?.kpis

  const handleExportCsv = () => {
    if (!eventos.length) return
    const headers = [
      'id',
      'estacion',
      'parcela',
      'fecha_inicio',
      'fecha_fin',
      'duracion_h',
      'precipitacion_mm',
      'intensidad_max_mmh',
      'origen',
    ]
    const rows = eventos.map((e) => [
      e.id,
      e.estacionNombre,
      e.parcelaNombre ?? '',
      formatDateTime(e.fechaInicio),
      formatDateTime(e.fechaFin),
      e.duracion_h.toFixed(2),
      e.precipitacion_mm.toFixed(1),
      e.intensidadMax_mmh.toFixed(1),
      e.fuente === 'medido' ? 'Medido' : 'Estimado por modelo',
    ])

    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n')

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(
      blob,
      `historial_lluvias_chiapas_${new Date().toISOString().split('T')[0]}.csv`,
    )

    toast.success('CSV exportado', {
      description: `Se exportaron ${eventos.length} eventos filtrados.`,
    })
  }

  const handleUpdateSubmit = async (id: string, data: EventoLluviaFormData) => {
    try {
      await updateEvento.mutateAsync({ id, data })
      setEditingEvento(null)
      toast.success('Evento actualizado correctamente')
    } catch (err) {
      toast.error('Error al actualizar evento', {
        description: err instanceof Error ? err.message : undefined,
      })
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingEvento) return
    try {
      await deleteEvento.mutateAsync(deletingEvento.id)
      setDeletingEvento(null)
      toast.success('Evento eliminado del historial')
    } catch (err) {
      toast.error('Error al eliminar evento', {
        description: err instanceof Error ? err.message : undefined,
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Historial de Eventos de Lluvia
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Análisis histórico, series temporales y gestión de registros en Chiapas · RF-04
        </p>
      </div>

      {/* Filtros */}
      <HistoryFilters
        filters={filters}
        defaultFilters={defaultFilters}
        estaciones={estaciones}
        parcelas={parcelas}
        hasFilteredEvents={eventos.length > 0}
        onChange={setFilters}
        onReset={() => setFilters(defaultFilters)}
        onExportCsv={handleExportCsv}
      />

      {isError ? (
        <Card>
          <CardContent className="pt-6">
            <ErrorState
              title="Error al cargar historial"
              message="No se pudieron obtener los eventos de lluvia."
              retry={() => refetch()}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* 4 KPIs */}
          <HistoryKpis kpis={kpis} isLoading={isLoading} />

          {/* Gráfica Recharts */}
          <HistoryChart
            series={series}
            agrupacion={filters.agrupacion}
            isLoading={isLoading}
          />

          {/* Tabla paginada */}
          <HistoryTable
            eventos={eventos}
            isLoading={isLoading}
            canWrite={canWrite}
            onEdit={setEditingEvento}
            onDelete={setDeletingEvento}
          />
        </>
      )}

      {/* Dialog Editar evento */}
      <EditEventoDialog
        evento={editingEvento}
        estaciones={estaciones}
        parcelas={parcelas}
        isSubmitting={updateEvento.isPending}
        onClose={() => setEditingEvento(null)}
        onSubmit={handleUpdateSubmit}
      />

      {/* Dialog Confirmar eliminación */}
      <ConfirmDialog
        open={!!deletingEvento}
        title="Eliminar evento de lluvia"
        description={
          <>
            ¿Confirmas que deseas eliminar el evento de{' '}
            <span className="font-semibold text-foreground">{deletingEvento?.estacionNombre}</span> (
            {deletingEvento ? formatDateTime(deletingEvento.fechaInicio) : ''},{' '}
            {deletingEvento?.precipitacion_mm.toFixed(1)} mm)? Esta acción no se puede deshacer.
          </>
        }
        confirmLabel="Eliminar"
        isPending={deleteEvento.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingEvento(null)}
      />
    </div>
  )
}

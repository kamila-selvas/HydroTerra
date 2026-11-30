import { useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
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
import { Button } from '@/shared/ui/button'
import { Card, CardContent } from '@/shared/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/shared/ui/dialog'
import { useRole } from '@/shared/hooks/useRole'
import { formatDateTime } from '@/shared/lib/utils'
import type { EventoLluvia, RainfallHistoryFilters } from '../types'
import type { EventoLluviaFormData } from '../schemas'

function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getDefaultFilters(): RainfallHistoryFilters {
  const hoy = new Date()
  const haceUnAnio = new Date(hoy)
  haceUnAnio.setFullYear(haceUnAnio.getFullYear() - 1)
  return {
    desde: formatLocalIsoDate(haceUnAnio),
    hasta: formatLocalIsoDate(hoy),
    agrupacion: 'mes',
  }
}

function escapeCsvCell(val: string | number | undefined): string {
  const s = String(val ?? '')
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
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
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `historial_lluvias_chiapas_${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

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
      <Dialog
        open={!!deletingEvento}
        onOpenChange={(open) => !open && setDeletingEvento(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Eliminar evento de lluvia
            </DialogTitle>
            <DialogDescription>
              ¿Confirmas que deseas eliminar el evento de{' '}
              <span className="font-semibold text-foreground">
                {deletingEvento?.estacionNombre}
              </span>{' '}
              ({deletingEvento ? formatDateTime(deletingEvento.fechaInicio) : ''},{' '}
              {deletingEvento?.precipitacion_mm.toFixed(1)} mm)? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeletingEvento(null)}
              disabled={deleteEvento.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
              disabled={deleteEvento.isPending}
              className="gap-2"
            >
              {deleteEvento.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

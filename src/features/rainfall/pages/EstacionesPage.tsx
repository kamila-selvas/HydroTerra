import { useState, useCallback, useMemo } from 'react'
import { MapPin, Plus, Wifi, WifiOff, AlertTriangle, Loader2 } from 'lucide-react'
import {
  useStations,
  useCreateStation,
  useUpdateStation,
  useDeactivateStation,
} from '../hooks/useStations'
import { StationMap } from '../components/StationMap'
import { StationTable } from '../components/StationTable'
import { StationDetail } from '../components/StationDetail'
import { StationDialog } from '../components/StationDialog'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/shared/ui/dialog'
import { useRole } from '@/shared/hooks/useRole'
import type { Estacion } from '../types'
import type { EstacionFormData } from '../schemas'

export function EstacionesPage() {
  const { data: estaciones = [], isLoading, isError, refetch } = useStations()
  const createStation = useCreateStation()
  const updateStation = useUpdateStation()
  const deactivateStation = useDeactivateStation()
  const { canWrite } = useRole()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [dialogState, setDialogState] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    station: Estacion | null
  }>({ open: false, mode: 'create', station: null })
  const [stationToDeactivate, setStationToDeactivate] = useState<Estacion | null>(null)

  const selectedStation = useMemo(
    () => estaciones.find((s) => s.id === selectedId) ?? null,
    [estaciones, selectedId],
  )

  const handleSelect = useCallback((id: string) => {
    setSelectedId((prev) => (prev === id ? null : id))
  }, [])

  const openCreate = () => {
    setDialogState({ open: true, mode: 'create', station: null })
  }

  const openEdit = (station: Estacion) => {
    setDialogState({ open: true, mode: 'edit', station })
  }

  const closeDialog = () => {
    setDialogState((prev) => ({ ...prev, open: false }))
  }

  const handleDialogSubmit = async (data: EstacionFormData) => {
    if (dialogState.mode === 'create') {
      const created = await createStation.mutateAsync(data)
      setSelectedId(created.id)
    } else if (dialogState.station) {
      await updateStation.mutateAsync({ id: dialogState.station.id, data })
    }
    closeDialog()
  }

  const handleConfirmDeactivate = async () => {
    if (!stationToDeactivate) return
    await deactivateStation.mutateAsync(stationToDeactivate.id)
    setStationToDeactivate(null)
  }

  const activasCount = estaciones.filter((e) => e.activa).length
  const inactivasCount = estaciones.length - activasCount

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Encabezado */}
      <div className="flex items-center justify-between flex-wrap gap-3 shrink-0">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Estaciones Meteorológicas
          </h2>
          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5 flex-wrap">
            <span>Red de estaciones en Chiapas · RF-04</span>
            {!isLoading && !isError && (
              <span className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-green-700 dark:text-green-400 font-medium">
                  <Wifi className="h-3 w-3" />
                  {activasCount} activas
                </span>
                <span className="text-muted-foreground/50">·</span>
                <span className="inline-flex items-center gap-1 text-gray-500">
                  <WifiOff className="h-3 w-3" />
                  {inactivasCount} inactivas
                </span>
              </span>
            )}
          </div>
        </div>

        {canWrite && (
          <Button size="sm" className="gap-2" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nueva estación
          </Button>
        )}
      </div>

      {/* Estado de error global */}
      {isError ? (
        <Card className="flex-1">
          <CardContent className="pt-6">
            <ErrorState
              title="No se pudieron cargar las estaciones"
              message="Verifica tu conexión o intenta recargar el listado de estaciones."
              retry={() => refetch()}
            />
          </CardContent>
        </Card>
      ) : (
        /* Layout tipo visor Dryp: mapa a la izquierda, detalle + tabla a la derecha */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
          {/* Panel izquierdo: Mapa MapLibre */}
          <Card className="lg:col-span-6 xl:col-span-7 overflow-hidden flex flex-col min-h-[380px] lg:min-h-[560px]">
            <CardHeader className="py-3 px-4 border-b shrink-0 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Mapa de Estaciones (Chiapas)
              </CardTitle>
              {selectedStation && (
                <span className="text-xs text-primary font-medium truncate max-w-[220px]">
                  Seleccionada: {selectedStation.clave}
                </span>
              )}
            </CardHeader>
            <CardContent className="p-0 flex-1 relative">
              {isLoading ? (
                <Skeleton className="w-full h-full min-h-[340px] rounded-none" />
              ) : (
                <StationMap
                  stations={estaciones}
                  selectedId={selectedId}
                  onSelect={handleSelect}
                  className="min-h-[340px]"
                />
              )}
            </CardContent>
          </Card>

          {/* Panel derecho: Detalle + Tabla */}
          <div className="lg:col-span-6 xl:col-span-5 flex flex-col gap-4 min-h-0 lg:overflow-y-auto pr-0.5">
            {/* Detalle y mini gráfica de la estación seleccionada */}
            {isLoading ? (
              <Skeleton className="h-64 w-full rounded-lg shrink-0" />
            ) : selectedStation ? (
              <StationDetail
                station={selectedStation}
                onEdit={openEdit}
                onDeactivate={(s) => setStationToDeactivate(s)}
              />
            ) : (
              <Card className="shrink-0">
                <CardContent className="p-0">
                  <EmptyState
                    icon={<MapPin className="h-6 w-6 text-primary opacity-70" />}
                    title="Ninguna estación seleccionada"
                    description="Haz clic en un marcador del mapa o en una fila de la tabla para ver su detalle y la precipitación de los últimos 14 días."
                    className="py-8 px-4"
                  />
                </CardContent>
              </Card>
            )}

            {/* Tabla TanStack */}
            <Card className="flex-1 flex flex-col">
              <CardHeader className="py-3 px-4 pb-2 shrink-0">
                <CardTitle className="text-sm font-semibold">Listado de Estaciones</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-1 flex-1">
                <StationTable
                  stations={estaciones}
                  isLoading={isLoading}
                  selectedId={selectedId}
                  onSelect={handleSelect}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Dialog Crear / Editar estación */}
      <StationDialog
        open={dialogState.open}
        mode={dialogState.mode}
        station={dialogState.station}
        onClose={closeDialog}
        onSubmit={handleDialogSubmit}
        isSubmitting={createStation.isPending || updateStation.isPending}
      />

      {/* Dialog Confirmar desactivación */}
      <Dialog
        open={!!stationToDeactivate}
        onOpenChange={(open) => !open && setStationToDeactivate(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Desactivar estación
            </DialogTitle>
            <DialogDescription>
              ¿Confirmas que deseas desactivar la estación{' '}
              <span className="font-semibold text-foreground">
                {stationToDeactivate?.nombre}
              </span>{' '}
              ({stationToDeactivate?.clave})? Dejará de mostrarse como activa en el mapa.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStationToDeactivate(null)}
              disabled={deactivateStation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDeactivate}
              disabled={deactivateStation.isPending}
              className="gap-2"
            >
              {deactivateStation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Desactivar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

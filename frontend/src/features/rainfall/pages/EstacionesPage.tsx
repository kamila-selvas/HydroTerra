import { useState, useCallback, useMemo } from 'react';
import { MapPin, Plus, Wifi, WifiOff } from 'lucide-react';
import {
  useStations,
  useCreateStation,
  useUpdateStation,
  useDeactivateStation,
} from '../hooks/useStations';
import { StationMap } from '../components/StationMap';
import { StationTable } from '../components/StationTable';
import { StationDetail } from '../components/StationDetail';
import { StationDialog } from '../components/StationDialog';
import { Button } from '@/shared/components/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/Card';
import { ConfirmDialog } from '@/shared/components/Modal';
import {
  DemoModeBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { useUserRole } from '@/shared/hooks/useUserRole';
import { useUiStore } from '@/shared/stores/useUiStore';
import type { Estacion } from '../types';
import type { EstacionFormData } from '../schemas';

export function EstacionesPage() {
  const { data: estaciones = [], isLoading, isError, refetch } = useStations();
  const createStation = useCreateStation();
  const updateStation = useUpdateStation();
  const deactivateStation = useDeactivateStation();
  const { canWrite } = useUserRole();
  const addToast = useUiStore((s) => s.addToast);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    station: Estacion | null;
  }>({ open: false, mode: 'create', station: null });
  const [stationToDeactivate, setStationToDeactivate] = useState<Estacion | null>(null);

  const selectedStation = useMemo(
    () => estaciones.find((s) => s.id === selectedId) ?? null,
    [estaciones, selectedId],
  );

  const handleSelect = useCallback((id: string) => {
    setSelectedId((prev) => (prev === id ? null : id));
  }, []);

  const openCreate = () => setDialogState({ open: true, mode: 'create', station: null });
  const openEdit = (station: Estacion) => setDialogState({ open: true, mode: 'edit', station });
  const closeDialog = () => setDialogState((prev) => ({ ...prev, open: false }));

  const handleDialogSubmit = async (data: EstacionFormData) => {
    try {
      if (dialogState.mode === 'create') {
        const created = await createStation.mutateAsync(data);
        setSelectedId(created.id);
        addToast(`Estación "${created.nombre}" registrada correctamente.`, 'success');
      } else if (dialogState.station) {
        await updateStation.mutateAsync({ id: dialogState.station.id, data });
        addToast(`Estación "${data.nombre}" actualizada correctamente.`, 'success');
      }
      closeDialog();
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'No se pudo guardar la estación.',
        'error',
      );
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!stationToDeactivate) return;
    try {
      await deactivateStation.mutateAsync(stationToDeactivate.id);
      addToast(`Estación "${stationToDeactivate.nombre}" desactivada.`, 'info');
      setStationToDeactivate(null);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'No se pudo desactivar la estación.',
        'error',
      );
    }
  };

  const activasCount = estaciones.filter((e) => e.activa).length;
  const inactivasCount = estaciones.length - activasCount;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
              Estaciones Meteorológicas
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-ink-secondary">
              <span>Red de monitoreo pluvial en Chiapas · RF-04</span>
              {!isLoading && !isError && (
                <span className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-status-success">
                    <Wifi className="h-3.5 w-3.5" />
                    {activasCount} activas
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-ink-secondary">
                    <WifiOff className="h-3.5 w-3.5" />
                    {inactivasCount} inactivas
                  </span>
                </span>
              )}
            </div>
          </div>

          {canWrite && (
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Nueva estación
            </Button>
          )}
        </div>

        <DemoModeBanner />

        {isError ? (
          <ErrorState
            title="No se pudieron cargar las estaciones"
            description="Verifica tu conexión o intenta recargar el listado de estaciones."
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="flex min-h-[380px] flex-col overflow-hidden lg:col-span-6 lg:min-h-[600px] xl:col-span-7">
              <CardHeader className="flex shrink-0 flex-row items-center justify-between border-b border-border-light px-4 py-3">
                <CardTitle className="flex items-center gap-2 text-sm font-bold">
                  <MapPin className="h-4 w-4 text-hydro" />
                  Mapa de Estaciones (Chiapas)
                </CardTitle>
                {selectedStation && (
                  <span className="max-w-[220px] truncate text-xs font-semibold text-hydro">
                    Seleccionada: {selectedStation.clave}
                  </span>
                )}
              </CardHeader>
              <CardContent className="relative flex-1 p-0">
                {isLoading ? (
                  <div className="p-4">
                    <LoadingSkeleton rows={6} />
                  </div>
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

            <div className="flex flex-col gap-4 lg:col-span-6 xl:col-span-5">
              {isLoading ? (
                <LoadingSkeleton rows={5} />
              ) : selectedStation ? (
                <StationDetail
                  station={selectedStation}
                  onEdit={openEdit}
                  onDeactivate={(s) => setStationToDeactivate(s)}
                />
              ) : (
                <EmptyState
                  title="Ninguna estación seleccionada"
                  description="Haz clic en un marcador del mapa o en una fila de la tabla para ver su detalle y la precipitación de los últimos 14 días."
                />
              )}

              <Card className="flex flex-1 flex-col">
                <CardHeader className="px-4 pb-2 pt-3">
                  <CardTitle className="text-sm font-bold">Listado de Estaciones</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 px-4 pb-4 pt-1">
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

        <StationDialog
          open={dialogState.open}
          mode={dialogState.mode}
          station={dialogState.station}
          onClose={closeDialog}
          onSubmit={handleDialogSubmit}
          isSubmitting={createStation.isPending || updateStation.isPending}
        />

        <ConfirmDialog
          open={!!stationToDeactivate}
          onOpenChange={(open) => !open && setStationToDeactivate(null)}
          title="Desactivar estación"
          message={`¿Confirmas que deseas desactivar la estación ${stationToDeactivate?.nombre ?? ''} (${stationToDeactivate?.clave ?? ''})? Dejará de mostrarse como activa en el mapa.`}
          confirmLabel="Desactivar"
          destructive
          onConfirm={() => void handleConfirmDeactivate()}
        />
      </div>
    </div>
  );
}

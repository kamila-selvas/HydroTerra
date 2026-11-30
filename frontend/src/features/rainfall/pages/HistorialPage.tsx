import { useState } from 'react';
import {
  useStations,
  useParcelas,
  useRainfallHistory,
  useUpdateEvento,
  useDeleteEvento,
} from '../hooks/useStations';
import { HistoryFilters } from '../components/HistoryFilters';
import { HistoryKpis } from '../components/HistoryKpis';
import { HistoryChart } from '../components/HistoryChart';
import { HistoryTable } from '../components/HistoryTable';
import { EditEventoDialog } from '../components/EditEventoDialog';
import { ConfirmDialog } from '@/shared/components/Modal';
import { DemoModeBanner, ErrorState } from '@/shared/components/StateFeedback';
import { useUserRole } from '@/shared/hooks/useUserRole';
import { useUiStore } from '@/shared/stores/useUiStore';
import {
  downloadBlob,
  escapeCsvCell,
  formatDateTime,
  getLastYearDateRange,
} from '@/shared/utils/formatters';
import type { EventoLluvia, RainfallHistoryFilters } from '../types';
import type { EventoLluviaFormData } from '../schemas';

function getDefaultFilters(): RainfallHistoryFilters {
  const { desde, hasta } = getLastYearDateRange();
  return { desde, hasta, agrupacion: 'mes' };
}

export function HistorialPage() {
  const { canWrite } = useUserRole();
  const addToast = useUiStore((s) => s.addToast);

  const [defaultFilters] = useState<RainfallHistoryFilters>(() => getDefaultFilters());
  const [filters, setFilters] = useState<RainfallHistoryFilters>(defaultFilters);
  const [editingEvento, setEditingEvento] = useState<EventoLluvia | null>(null);
  const [deletingEvento, setDeletingEvento] = useState<EventoLluvia | null>(null);

  const { data: estaciones = [] } = useStations();
  const { data: parcelas = [] } = useParcelas();
  const { data: historyData, isLoading, isError, refetch } = useRainfallHistory(filters);

  const updateEvento = useUpdateEvento();
  const deleteEvento = useDeleteEvento();

  const eventos = historyData?.eventos ?? [];
  const series = historyData?.series ?? [];
  const kpis = historyData?.kpis;

  const handleExportCsv = () => {
    if (!eventos.length) return;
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
    ];
    const rows = eventos.map((e) => [
      e.id,
      e.estacionNombre,
      e.parcelaNombre ?? '',
      formatDateTime(e.fechaInicio),
      formatDateTime(e.fechaFin),
      e.duracion_h.toFixed(2),
      e.precipitacion_mm.toFixed(1),
      e.intensidadMax_mmh.toFixed(1),
      e.fuente === 'measured' ? 'Medido' : 'Estimado',
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(
      blob,
      `historial_lluvias_chiapas_${new Date().toISOString().split('T')[0]}.csv`,
    );

    addToast(`CSV exportado con ${eventos.length} eventos filtrados.`, 'success');
  };

  const handleUpdateSubmit = async (id: string, data: EventoLluviaFormData) => {
    try {
      await updateEvento.mutateAsync({ id, data });
      setEditingEvento(null);
      addToast('Evento actualizado correctamente.', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Error al actualizar el evento.',
        'error',
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvento) return;
    try {
      await deleteEvento.mutateAsync(deletingEvento.id);
      setDeletingEvento(null);
      addToast('Evento eliminado del historial.', 'info');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Error al eliminar el evento.',
        'error',
      );
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
            Historial de Eventos de Lluvia
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Análisis histórico, series temporales y gestión de registros en Chiapas · RF-04
          </p>
        </div>

        <DemoModeBanner />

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
          <ErrorState
            title="Error al cargar historial"
            description="No se pudieron obtener los eventos de lluvia."
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <HistoryKpis kpis={kpis} isLoading={isLoading} />
            <HistoryChart series={series} agrupacion={filters.agrupacion} isLoading={isLoading} />
            <HistoryTable
              eventos={eventos}
              isLoading={isLoading}
              canWrite={canWrite}
              onEdit={setEditingEvento}
              onDelete={setDeletingEvento}
            />
          </>
        )}

        <EditEventoDialog
          evento={editingEvento}
          estaciones={estaciones}
          parcelas={parcelas}
          isSubmitting={updateEvento.isPending}
          onClose={() => setEditingEvento(null)}
          onSubmit={handleUpdateSubmit}
        />

        <ConfirmDialog
          open={!!deletingEvento}
          onOpenChange={(open) => !open && setDeletingEvento(null)}
          title="Eliminar evento de lluvia"
          message={`¿Confirmas que deseas eliminar el evento de ${deletingEvento?.estacionNombre ?? ''} (${deletingEvento ? formatDateTime(deletingEvento.fechaInicio) : ''}, ${deletingEvento?.precipitacion_mm.toFixed(1) ?? '0'} mm)? Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          destructive
          onConfirm={() => void handleConfirmDelete()}
        />
      </div>
    </div>
  );
}

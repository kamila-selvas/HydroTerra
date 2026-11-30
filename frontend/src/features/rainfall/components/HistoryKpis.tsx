import { KpiCard, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { formatNumber } from '@/shared/utils/formatters';
import type { RainfallHistoryKpis } from '../types';

interface HistoryKpisProps {
  kpis?: RainfallHistoryKpis;
  isLoading: boolean;
}

export function HistoryKpis({ kpis, isLoading }: HistoryKpisProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <LoadingSkeleton key={i} rows={2} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="Precipitación total"
        value={`${formatNumber(kpis?.precipitacionTotal_mm ?? 0, 1)} mm`}
        meta="Lámina acumulada en el periodo"
      />
      <KpiCard
        label="Nº de eventos"
        value={(kpis?.totalEventos ?? 0).toLocaleString('es-MX')}
        meta="Eventos registrados filtrados"
      />
      <KpiCard
        label="Intensidad máxima"
        value={`${formatNumber(kpis?.intensidadMax_mmh ?? 0, 1)} mm/h`}
        meta="Pico de intensidad observado"
      />
      <KpiCard
        label="Duración promedio"
        value={`${formatNumber(kpis?.duracionPromedio_h ?? 0, 2)} h`}
        meta="Media por evento de lluvia"
      />
    </div>
  );
}

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { EmptyState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { formatNumber, RECHARTS_TOOLTIP_STYLE } from '@/shared/utils/formatters';
import type { AgrupacionPeriodo, RainfallHistorySeriesItem } from '../types';

interface HistoryChartProps {
  series: RainfallHistorySeriesItem[];
  agrupacion: AgrupacionPeriodo;
  isLoading: boolean;
}

const AGRUPACION_LABEL: Record<AgrupacionPeriodo, string> = {
  dia: 'día',
  mes: 'mes',
  anio: 'año',
};

export function HistoryChart({ series, agrupacion, isLoading }: HistoryChartProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 className="h-4 w-4 text-hydro" />
          Precipitación acumulada e intensidad máxima por {AGRUPACION_LABEL[agrupacion]}
        </CardTitle>
        <CardDescription>
          Barras: precipitación acumulada (mm) · Línea: intensidad máxima (mm/h). Arrastra el control
          inferior para hacer zoom.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <LoadingSkeleton rows={6} />
        ) : series.length === 0 ? (
          <EmptyState
            title="Sin datos para graficar"
            description="Ajusta los filtros para visualizar la serie histórica."
          />
        ) : (
          <ResponsiveContainer width="100%" height={340}>
            <ComposedChart data={series} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="periodo" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis yAxisId="left" unit=" mm" tick={{ fontSize: 11, fill: '#475569' }} width={60} />
              <YAxis
                yAxisId="right"
                orientation="right"
                unit=" mm/h"
                tick={{ fontSize: 11, fill: '#475569' }}
                width={68}
              />
              <Tooltip
                contentStyle={RECHARTS_TOOLTIP_STYLE}
                formatter={(value, name) => {
                  const num = Number(value ?? 0);
                  const label = String(name ?? '');
                  if (label.includes('Intensidad')) {
                    return [`${formatNumber(num, 1)} mm/h`, label];
                  }
                  return [`${formatNumber(num, 1)} mm`, label];
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                yAxisId="left"
                dataKey="precipitacion_mm"
                name="Precipitación acumulada (mm)"
                fill="#0369A1"
                radius={[3, 3, 0, 0]}
                maxBarSize={42}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="intensidadMax_mmh"
                name="Intensidad máxima (mm/h)"
                stroke="#D97706"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              {series.length > 3 && (
                <Brush dataKey="periodo" height={24} stroke="#0369A1" travellerWidth={8} />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  ComposedChart,
  Line,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
} from 'recharts';
import { BarChart3, Activity, Radar as RadarIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { cn } from '@/shared/utils/cn';
import { formatNumber, RECHARTS_TOOLTIP_STYLE } from '@/shared/utils/formatters';
import { SCENARIO_COLORS } from '../lib/hydrology';
import type { EscenarioMetricas } from '../types';

interface ComparisonChartsProps {
  resultados: EscenarioMetricas[];
  isLoading: boolean;
}

export function ComparisonCharts({ resultados, isLoading }: ComparisonChartsProps) {
  const [showEscurrido, setShowEscurrido] = useState(true);
  const [showInfiltrado, setShowInfiltrado] = useState(true);
  const [showPrecip, setShowPrecip] = useState(true);
  const [hiddenHydroIds, setHiddenHydroIds] = useState<string[]>([]);
  const [areaChartMode, setAreaChartMode] = useState<'bar' | 'radar'>('bar');
  const [hiddenAreaIds, setHiddenAreaIds] = useState<string[]>([]);

  const volumenData = useMemo(
    () =>
      resultados.map((r) => ({
        nombre: r.escenario.nombre,
        escurrido_m3: r.volumenEscurrido_m3,
        infiltrado_m3: r.volumenInfiltrado_m3,
      })),
    [resultados],
  );

  const hydroData = useMemo(() => {
    if (resultados.length === 0) return [];
    const maxLen = Math.max(...resultados.map((r) => r.serieTemporal.length));
    const refMax = [...resultados].sort(
      (a, b) => b.escenario.precipitacion_mm - a.escenario.precipitacion_mm,
    )[0];

    return Array.from({ length: maxLen }, (_, idx) => {
      const puntoRef = refMax.serieTemporal[idx];
      const tiempo_h = puntoRef ? puntoRef.tiempo_h : Number((idx * 0.5).toFixed(1));
      const row: Record<string, string | number> = {
        etiqueta: `${tiempo_h.toFixed(1)} h`,
        precipitacion_ref_mm: puntoRef?.precipitacion_mm ?? 0,
      };
      resultados.forEach((r) => {
        row[`q_${r.escenario.id}`] = r.serieTemporal[idx]?.escurrimiento_mm ?? 0;
      });
      return row;
    });
  }, [resultados]);

  const areaData = useMemo(() => {
    if (resultados.length === 0) return [];
    const zonas = resultados[0].zonasAcumulacion.map((z) => z.zona);
    return zonas.map((zona, zIdx) => {
      const row: Record<string, string | number> = { zona };
      resultados.forEach((r) => {
        row[r.escenario.id] = r.zonasAcumulacion[zIdx]?.area_ha ?? 0;
      });
      return row;
    });
  }, [resultados]);

  const toggleId = (id: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <LoadingSkeleton rows={6} />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-4 w-4 text-hydro" />
                  Volumen escurrido vs. infiltrado (m³)
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Balance volumétrico por escenario bajo SCS-CN.
                </CardDescription>
              </div>
              <ProvenanceBadge provenance="estimated" isDemo={ENV_CONFIG.useMocks} />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <SeriesToggleChip
                label="Vol. escurrido (m³)"
                color="#0369A1"
                active={showEscurrido}
                onClick={() => setShowEscurrido((v) => !v)}
              />
              <SeriesToggleChip
                label="Vol. infiltrado (m³)"
                color="#166534"
                active={showInfiltrado}
                onClick={() => setShowInfiltrado((v) => !v)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={volumenData} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="nombre" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis unit=" m³" tick={{ fontSize: 11, fill: '#475569' }} width={70} />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v, name) => [`${formatNumber(Number(v ?? 0), 1)} m³`, String(name ?? '')]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {showEscurrido && (
                  <Bar
                    dataKey="escurrido_m3"
                    name="Volumen escurrido (m³)"
                    fill="#0369A1"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={42}
                  />
                )}
                {showInfiltrado && (
                  <Bar
                    dataKey="infiltrado_m3"
                    name="Volumen infiltrado (m³)"
                    fill="#166534"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={42}
                  />
                )}
                <Brush dataKey="nombre" height={22} stroke="#0369A1" travellerWidth={8} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-hydro" />
                  Hietograma + Hidrograma temporal
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Precipitación incremental (mm) vs. escurrimiento por intervalo (mm).
                </CardDescription>
              </div>
              <ProvenanceBadge provenance="estimated" isDemo={ENV_CONFIG.useMocks} />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <SeriesToggleChip
                label="Hietograma ref. (mm)"
                color="#7DD3FC"
                active={showPrecip}
                onClick={() => setShowPrecip((v) => !v)}
              />
              {resultados.map((r, idx) => (
                <SeriesToggleChip
                  key={r.escenario.id}
                  label={r.escenario.nombre}
                  color={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                  active={!hiddenHydroIds.includes(r.escenario.id)}
                  onClick={() => toggleId(r.escenario.id, setHiddenHydroIds)}
                />
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={hydroData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="etiqueta" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis yAxisId="left" unit=" mm" tick={{ fontSize: 11, fill: '#475569' }} width={56} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  unit=" mm"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  width={56}
                />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v, name) => [`${formatNumber(Number(v ?? 0), 2)} mm`, String(name ?? '')]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {showPrecip && (
                  <Bar
                    yAxisId="left"
                    dataKey="precipitacion_ref_mm"
                    name="Precipitación (mm)"
                    fill="#7DD3FC"
                    fillOpacity={0.75}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={28}
                  />
                )}
                {resultados.map((r, idx) =>
                  hiddenHydroIds.includes(r.escenario.id) ? null : (
                    <Line
                      key={r.escenario.id}
                      yAxisId="right"
                      type="monotone"
                      dataKey={`q_${r.escenario.id}`}
                      name={`Escurrimiento · ${r.escenario.nombre}`}
                      stroke={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                      strokeWidth={2}
                      dot={{ r: 2.5 }}
                    />
                  ),
                )}
                <Brush dataKey="etiqueta" height={22} stroke="#0369A1" travellerWidth={8} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <RadarIcon className="h-4 w-4 text-hydro" />
                Áreas de acumulación por zona del terreno (ha)
              </CardTitle>
              <CardDescription className="mt-0.5">
                Distribución espacial estimada de encharcamiento y acumulación por micro-zona.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Modo de visualización de áreas de acumulación"
                className="inline-flex rounded border border-border-interactive bg-surface-subtle p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setAreaChartMode('bar')}
                  className={cn(
                    'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                    areaChartMode === 'bar'
                      ? 'bg-brand-secondary text-white'
                      : 'text-ink-secondary hover:text-ink-primary',
                  )}
                >
                  Barras
                </button>
                <button
                  type="button"
                  onClick={() => setAreaChartMode('radar')}
                  className={cn(
                    'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                    areaChartMode === 'radar'
                      ? 'bg-brand-secondary text-white'
                      : 'text-ink-secondary hover:text-ink-primary',
                  )}
                >
                  Radar
                </button>
              </div>
              <ProvenanceBadge provenance="estimated" isDemo={ENV_CONFIG.useMocks} />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2">
            {resultados.map((r, idx) => (
              <SeriesToggleChip
                key={r.escenario.id}
                label={r.escenario.nombre}
                color={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                active={!hiddenAreaIds.includes(r.escenario.id)}
                onClick={() => toggleId(r.escenario.id, setHiddenAreaIds)}
              />
            ))}
          </div>
        </CardHeader>

        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            {areaChartMode === 'bar' ? (
              <BarChart data={areaData} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="zona" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis unit=" ha" tick={{ fontSize: 11, fill: '#475569' }} width={56} />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v, name) => [`${formatNumber(Number(v ?? 0), 2)} ha`, String(name ?? '')]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {resultados.map((r, idx) =>
                  hiddenAreaIds.includes(r.escenario.id) ? null : (
                    <Bar
                      key={r.escenario.id}
                      dataKey={r.escenario.id}
                      name={r.escenario.nombre}
                      fill={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={36}
                    />
                  ),
                )}
                <Brush dataKey="zona" height={22} stroke="#0369A1" travellerWidth={8} />
              </BarChart>
            ) : (
              <RadarChart data={areaData} outerRadius="72%">
                <PolarGrid stroke="#CBD5E1" />
                <PolarAngleAxis dataKey="zona" tick={{ fontSize: 11, fill: '#475569' }} />
                <PolarRadiusAxis tick={{ fontSize: 10, fill: '#475569' }} />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v, name) => [`${formatNumber(Number(v ?? 0), 2)} ha`, String(name ?? '')]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {resultados.map((r, idx) =>
                  hiddenAreaIds.includes(r.escenario.id) ? null : (
                    <Radar
                      key={r.escenario.id}
                      name={r.escenario.nombre}
                      dataKey={r.escenario.id}
                      stroke={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                      fill={SCENARIO_COLORS[idx % SCENARIO_COLORS.length]}
                      fillOpacity={0.2}
                    />
                  ),
                )}
              </RadarChart>
            )}
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function SeriesToggleChip({
  label,
  color,
  active,
  onClick,
}: {
  label: string;
  color: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-0.5 text-[11px] font-semibold transition-opacity',
        active ? 'bg-surface-card text-ink-primary opacity-100' : 'bg-surface-subtle text-ink-secondary opacity-50',
      )}
    >
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </button>
  );
}

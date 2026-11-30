import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, BarChart3, Droplets, Gauge } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/Card';
import { EmptyState, ErrorState, KpiCard, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatNumber, RECHARTS_TOOLTIP_STYLE } from '@/shared/utils/formatters';
import { etiquetaMetodo } from '../lib/hydrology';
import type { SimulationRecord } from '../types';
import { EstimatedModelBadge } from './SimulationNotice';

interface SimulationResultsPanelProps {
  result: SimulationRecord | null;
  isLoading: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
}

export function SimulationResultsPanel({
  result,
  isLoading,
  errorMessage,
  onRetry,
}: SimulationResultsPanelProps) {
  const [balanceUnit, setBalanceUnit] = useState<'m3' | 'mm'>('m3');
  const [showPrecip, setShowPrecip] = useState(true);
  const [showEscurrimiento, setShowEscurrimiento] = useState(true);
  const [showCaudal, setShowCaudal] = useState(true);

  const balanceData = useMemo(() => {
    if (!result) return [];
    if (balanceUnit === 'm3') {
      return [
        {
          concepto: 'Volumen escurrido',
          valor: result.volumenEscurrido_m3,
          porcentaje: result.porcentajeEscurrimiento,
          color: '#0369A1',
        },
        {
          concepto: 'Volumen infiltrado',
          valor: result.volumenInfiltrado_m3,
          porcentaje: result.porcentajeInfiltracion,
          color: '#166534',
        },
      ];
    }
    return [
      {
        concepto: 'Lámina escurrida (Q)',
        valor: result.laminaEscurrida_mm,
        porcentaje: result.porcentajeEscurrimiento,
        color: '#0369A1',
      },
      {
        concepto: 'Lámina infiltrada',
        valor: result.infiltrado_mm,
        porcentaje: result.porcentajeInfiltracion,
        color: '#166534',
      },
    ];
  }, [result, balanceUnit]);

  if (errorMessage) {
    return (
      <ErrorState
        title="No se pudo ejecutar la simulación"
        description={errorMessage}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <LoadingSkeleton rows={2} />
          <LoadingSkeleton rows={2} />
          <LoadingSkeleton rows={2} />
          <LoadingSkeleton rows={2} />
        </div>
        <LoadingSkeleton rows={6} />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (!result) {
    return (
      <EmptyState
        title="Sin resultados de simulación cargados"
        description="Configura los parámetros del evento de lluvia en el panel izquierdo y presiona «Ejecutar simulación», o selecciona una simulación previa en el historial inferior."
      />
    );
  }

  const { parametros } = result;

  return (
    <div className="space-y-4">
      {/* Encabezado contextual del resultado activo */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="hydro">{etiquetaMetodo(parametros.metodo)}</Badge>
              <EstimatedModelBadge />
            </div>
            <h2 className="text-base font-bold text-ink-primary">
              {result.parcelaNombre}
              {result.parcelaMunicipio ? ` · ${result.parcelaMunicipio}` : ''}
            </h2>
            <p className="text-xs text-ink-secondary">
              Ejecutada el {formatDateTime(result.fecha)} · Responsable: {result.usuario}
            </p>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-md border border-border-light bg-surface-subtle px-3 py-2 text-xs text-ink-secondary">
            <span>
              P: <strong className="text-ink-primary">{formatNumber(parametros.precipitacion_mm, 1)} mm</strong>
            </span>
            <span>
              I: <strong className="text-ink-primary">{formatNumber(parametros.intensidad_mmh, 1)} mm/h</strong>
            </span>
            <span>
              D: <strong className="text-ink-primary">{formatNumber(parametros.duracion_h, 1)} h</strong>
            </span>
            <span>
              CN: <strong className="text-ink-primary">{parametros.cn}</strong>
            </span>
            <span>
              C: <strong className="text-ink-primary">{formatNumber(parametros.coeficienteC, 2)}</strong>
            </span>
            <span>
              S: <strong className="text-ink-primary">{formatNumber(result.S_mm, 1)} mm</strong>
            </span>
            <span>
              Ia: <strong className="text-ink-primary">{formatNumber(result.Ia_mm, 1)} mm</strong>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 4 tarjetas KPI */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <KpiCard
          label="Lámina escurrida (Q)"
          value={`${formatNumber(result.laminaEscurrida_mm, 2)} mm`}
          meta={`${formatNumber(result.porcentajeEscurrimiento, 1)} % de P (${formatNumber(parametros.precipitacion_mm, 1)} mm) · ${etiquetaMetodo(parametros.metodo)}`}
        />
        <KpiCard
          label="Volumen escurrido"
          value={`${formatNumber(result.volumenEscurrido_m3, 1)} m³`}
          meta={`Sobre ${formatNumber(parametros.area_ha, 2)} ha de superficie`}
        />
        <KpiCard
          label="Volumen infiltrado"
          value={`${formatNumber(result.volumenInfiltrado_m3, 1)} m³`}
          meta={`${formatNumber(result.infiltrado_mm, 2)} mm retenidos (${formatNumber(result.porcentajeInfiltracion, 1)} %)`}
        />
        <KpiCard
          label="Caudal pico (Qp)"
          value={`${formatNumber(result.caudalPico_m3s, 3)} m³/s`}
          meta={`Fórmula racional: C=${formatNumber(parametros.coeficienteC, 2)} · I=${formatNumber(parametros.intensidad_mmh, 1)} mm/h`}
        />
      </div>

      {/* Gráfica 1: Infiltración vs Escurrimiento */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="h-4 w-4 text-hydro" aria-hidden="true" />
                Infiltración vs. Escurrimiento
              </CardTitle>
              <CardDescription className="mt-0.5">
                Partición del balance hídrico superficial ({balanceUnit === 'm3' ? 'm³' : 'mm'}).
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Unidad de balance hídrico"
                className="inline-flex rounded border border-border-interactive bg-surface-subtle p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={balanceUnit === 'm3'}
                  onClick={() => setBalanceUnit('m3')}
                  className={cn(
                    'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                    balanceUnit === 'm3'
                      ? 'bg-brand-secondary text-white'
                      : 'text-ink-secondary hover:text-ink-primary',
                  )}
                >
                  Volumen (m³)
                </button>
                <button
                  type="button"
                  aria-pressed={balanceUnit === 'mm'}
                  onClick={() => setBalanceUnit('mm')}
                  className={cn(
                    'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                    balanceUnit === 'mm'
                      ? 'bg-brand-secondary text-white'
                      : 'text-ink-secondary hover:text-ink-primary',
                  )}
                >
                  Lámina (mm)
                </button>
              </div>
              <EstimatedModelBadge />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={balanceData} margin={{ top: 10, right: 20, left: 8, bottom: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="concepto" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis
                unit={balanceUnit === 'm3' ? ' m³' : ' mm'}
                tick={{ fontSize: 11, fill: '#475569' }}
                width={76}
              />
              <Tooltip
                contentStyle={RECHARTS_TOOLTIP_STYLE}
                formatter={(v) => [
                  `${formatNumber(Number(v ?? 0), balanceUnit === 'm3' ? 1 : 2)} ${balanceUnit === 'm3' ? 'm³' : 'mm'}`,
                  'Estimación',
                ]}
              />
              <Bar dataKey="valor" name="Balance hídrico" radius={[4, 4, 0, 0]} maxBarSize={72}>
                {balanceData.map((entry) => (
                  <Cell key={entry.concepto} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-6 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="h-3.5 w-3.5 text-hydro" aria-hidden="true" />
              Escurrimiento:{' '}
              <strong className="text-ink-primary">
                {formatNumber(result.porcentajeEscurrimiento, 1)} %
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
              Infiltración:{' '}
              <strong className="text-ink-primary">
                {formatNumber(result.porcentajeInfiltracion, 1)} %
              </strong>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Gráfica 2: Hietograma + Hidrograma interactivo con Brush */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-hydro" aria-hidden="true" />
                Hietograma e Hidrograma de respuesta
              </CardTitle>
              <CardDescription className="mt-0.5">
                Precipitación incremental (mm), escurrimiento por intervalo (mm) y caudal estimado
                (m³/s). Usa el deslizador inferior para acercar el pico.
              </CardDescription>
            </div>
            <EstimatedModelBadge />
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2">
            <SeriesChip
              label="Hietograma · Precipitación (mm)"
              color="#7DD3FC"
              active={showPrecip}
              onClick={() => setShowPrecip((v) => !v)}
            />
            <SeriesChip
              label="Escurrimiento incremental (mm)"
              color="#0369A1"
              active={showEscurrimiento}
              onClick={() => setShowEscurrimiento((v) => !v)}
            />
            <SeriesChip
              label="Hidrograma · Caudal (m³/s)"
              color="#14532D"
              active={showCaudal}
              onClick={() => setShowCaudal((v) => !v)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={310}>
            <ComposedChart
              data={result.serieTemporal}
              margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="etiqueta" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis
                yAxisId="left"
                unit=" mm"
                tick={{ fontSize: 11, fill: '#475569' }}
                width={58}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                unit=" m³/s"
                tick={{ fontSize: 11, fill: '#475569' }}
                width={66}
              />
              <Tooltip
                contentStyle={RECHARTS_TOOLTIP_STYLE}
                formatter={(v, name) => {
                  const label = String(name ?? '');
                  const isFlow = label.includes('m³/s');
                  return [
                    `${formatNumber(Number(v ?? 0), isFlow ? 3 : 2)} ${isFlow ? 'm³/s' : 'mm'}`,
                    label,
                  ];
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {showPrecip && (
                <Bar
                  yAxisId="left"
                  dataKey="precipitacion_mm"
                  name="Precipitación (mm)"
                  fill="#7DD3FC"
                  fillOpacity={0.8}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={26}
                />
              )}
              {showEscurrimiento && (
                <Bar
                  yAxisId="left"
                  dataKey="escurrimiento_mm"
                  name="Escurrimiento (mm)"
                  fill="#0369A1"
                  fillOpacity={0.85}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={20}
                />
              )}
              {showCaudal && (
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="caudal_m3s"
                  name="Caudal (m³/s)"
                  stroke="#14532D"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#14532D' }}
                  activeDot={{ r: 5 }}
                />
              )}
              <Brush dataKey="etiqueta" height={24} stroke="#0369A1" travellerWidth={8} />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function SeriesChip({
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
        active
          ? 'bg-surface-card text-ink-primary opacity-100'
          : 'bg-surface-subtle text-ink-secondary opacity-50',
      )}
    >
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </button>
  );
}

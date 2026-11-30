import { useMemo, useState } from 'react'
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
} from 'recharts'
import { BarChart3, Activity, Radar as RadarIcon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Skeleton } from '@/shared/ui/skeleton'
import { cn, formatNumber, RECHARTS_TOOLTIP_STYLE } from '@/shared/lib/utils'
import { SCENARIO_COLORS } from './ScenarioSelector'
import type { EscenarioMetricas } from '../types'

interface ComparisonChartsProps {
  resultados: EscenarioMetricas[]
  isLoading: boolean
}

export function ComparisonCharts({ resultados, isLoading }: ComparisonChartsProps) {
  // Toggles de series para cada gráfica
  const [showEscurrido, setShowEscurrido] = useState(true)
  const [showInfiltrado, setShowInfiltrado] = useState(true)

  const [showPrecip, setShowPrecip] = useState(true)
  const [hiddenHydroIds, setHiddenHydroIds] = useState<string[]>([])

  const [areaChartMode, setAreaChartMode] = useState<'bar' | 'radar'>('bar')
  const [hiddenAreaIds, setHiddenAreaIds] = useState<string[]>([])

  // Datos (a): Volumen escurrido vs infiltrado
  const volumenData = useMemo(
    () =>
      resultados.map((r) => ({
        nombre: r.escenario.nombre,
        escurrido_m3: r.volumenEscurrido_m3,
        infiltrado_m3: r.volumenInfiltrado_m3,
      })),
    [resultados],
  )

  // Datos (b): Hietograma (escenario de mayor lluvia o base) + hidrogramas por escenario
  const hydroData = useMemo(() => {
    if (resultados.length === 0) return []
    const maxLen = Math.max(...resultados.map((r) => r.serieTemporal.length))
    // Escenario con mayor precipitación para mostrar el hietograma completo de referencia
    const refMax = [...resultados].sort(
      (a, b) => b.escenario.precipitacion_mm - a.escenario.precipitacion_mm,
    )[0]

    return Array.from({ length: maxLen }, (_, idx) => {
      const puntoRef = refMax.serieTemporal[idx]
      const tiempo_h = puntoRef ? puntoRef.tiempo_h : Number((idx * 0.5).toFixed(1))
      const row: Record<string, string | number> = {
        etiqueta: `${tiempo_h.toFixed(1)} h`,
        precipitacion_ref_mm: puntoRef?.precipitacion_mm ?? 0,
      }
      resultados.forEach((r) => {
        row[`q_${r.escenario.id}`] = r.serieTemporal[idx]?.escurrimiento_mm ?? 0
      })
      return row
    })
  }, [resultados])

  // Datos (c): Áreas de acumulación por zona fisiográfica
  const areaData = useMemo(() => {
    if (resultados.length === 0) return []
    const zonas = resultados[0].zonasAcumulacion.map((z) => z.zona)
    return zonas.map((zona, zIdx) => {
      const row: Record<string, string | number> = { zona }
      resultados.forEach((r) => {
        row[r.escenario.id] = r.zonasAcumulacion[zIdx]?.area_ha ?? 0
      })
      return row
    })
  }, [resultados])

  const toggleId = (id: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Skeleton className="h-96 w-full rounded-lg" />
        <Skeleton className="h-96 w-full rounded-lg" />
        <Skeleton className="h-96 w-full rounded-lg xl:col-span-2" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* (a) Barras agrupadas: Volumen escurrido vs infiltrado */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Volumen escurrido vs. infiltrado (m³)
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Balance volumétrico por escenario bajo SCS-CN.
                </CardDescription>
              </div>
              <Badge variant="estimado">Estimado por modelo</Badge>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <SeriesToggleChip
                label="Vol. escurrido (m³)"
                color="#1d4ed8"
                active={showEscurrido}
                onClick={() => setShowEscurrido((v) => !v)}
              />
              <SeriesToggleChip
                label="Vol. infiltrado (m³)"
                color="#0d9488"
                active={showInfiltrado}
                onClick={() => setShowInfiltrado((v) => !v)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={volumenData} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                <YAxis unit=" m³" tick={{ fontSize: 11 }} width={70} />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v: number, name: string) => [`${formatNumber(v, 1)} m³`, name]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {showEscurrido && (
                  <Bar
                    dataKey="escurrido_m3"
                    name="Volumen escurrido (m³)"
                    fill="#1d4ed8"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={42}
                  />
                )}
                {showInfiltrado && (
                  <Bar
                    dataKey="infiltrado_m3"
                    name="Volumen infiltrado (m³)"
                    fill="#0d9488"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={42}
                  />
                )}
                <Brush dataKey="nombre" height={22} stroke="#1d4ed8" travellerWidth={8} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* (b) Hietograma + Hidrograma */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  Hietograma + Hidrograma temporal
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Precipitación incremental (mm) vs. escurrimiento por intervalo (mm).
                </CardDescription>
              </div>
              <Badge variant="estimado">Estimado por modelo</Badge>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <SeriesToggleChip
                label="Hietograma ref. (mm)"
                color="#93c5fd"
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
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="etiqueta" tick={{ fontSize: 11 }} />
                <YAxis
                  yAxisId="left"
                  unit=" mm"
                  tick={{ fontSize: 11 }}
                  width={56}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  unit=" mm"
                  tick={{ fontSize: 11 }}
                  width={56}
                />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v: number, name: string) => [`${formatNumber(v, 2)} mm`, name]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {showPrecip && (
                  <Bar
                    yAxisId="left"
                    dataKey="precipitacion_ref_mm"
                    name="Precipitación (mm)"
                    fill="#93c5fd"
                    fillOpacity={0.7}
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
                <Brush dataKey="etiqueta" height={22} stroke="#1d4ed8" travellerWidth={8} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* (c) Áreas de acumulación por zona (Barras con Brush o Radar) */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <RadarIcon className="h-4 w-4 text-primary" />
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
                className="inline-flex rounded-md border bg-muted/40 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setAreaChartMode('bar')}
                  className={cn(
                    'px-2.5 py-1 rounded-sm text-xs font-medium transition-colors',
                    areaChartMode === 'bar'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Barras
                </button>
                <button
                  type="button"
                  onClick={() => setAreaChartMode('radar')}
                  className={cn(
                    'px-2.5 py-1 rounded-sm text-xs font-medium transition-colors',
                    areaChartMode === 'radar'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Radar
                </button>
              </div>
              <Badge variant="estimado">Estimado por modelo</Badge>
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
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="zona" tick={{ fontSize: 11 }} />
                <YAxis unit=" ha" tick={{ fontSize: 11 }} width={56} />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v: number, name: string) => [`${formatNumber(v, 2)} ha`, name]}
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
                <Brush dataKey="zona" height={22} stroke="#1d4ed8" travellerWidth={8} />
              </BarChart>
            ) : (
              <RadarChart data={areaData} outerRadius="72%">
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="zona" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v: number, name: string) => [`${formatNumber(v, 2)} ha`, name]}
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
  )
}

function SeriesToggleChip({
  label,
  color,
  active,
  onClick,
}: {
  label: string
  color: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-opacity',
        active ? 'opacity-100 bg-background' : 'opacity-45 bg-muted',
      )}
    >
      <span
        className="h-2 w-2 rounded-full shrink-0"
        style={{ backgroundColor: color }}
      />
      {label}
    </button>
  )
}

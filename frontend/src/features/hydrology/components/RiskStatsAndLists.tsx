import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, BarChart3, Crosshair, MapPinned, ShieldAlert } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/StateFeedback';
import { formatNumber, RECHARTS_TOOLTIP_STYLE } from '@/shared/utils/formatters';
import { RISK_LEVEL_MAP } from '../lib/riskMaps';
import type {
  NeighborAffectedParcel,
  OverflowPoint,
  RiskLevelStat,
  RiskType,
} from '../types';
import { EstimatedModelBadge } from './SimulationNotice';

interface RiskStatsAndListsProps {
  tipo: RiskType;
  unidad: string;
  totalAreaHa: number;
  stats: RiskLevelStat[];
  overflowPoints: OverflowPoint[];
  neighborParcels: NeighborAffectedParcel[];
  onLocatePoint: (coords: [number, number]) => void;
}

export function RiskStatsAndLists({
  tipo,
  unidad,
  totalAreaHa,
  stats,
  overflowPoints,
  neighborParcels,
  onLocatePoint,
}: RiskStatsAndListsProps) {
  return (
    <div className="space-y-5">
      {/* Estadísticas de superficie afectada: Tabla + Gráfica Recharts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-6">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">Superficie afectada por nivel de riesgo</CardTitle>
                <CardDescription className="mt-0.5">
                  Distribución estimada sobre {formatNumber(totalAreaHa, 2)} ha según los umbrales
                  activos ({unidad}).
                </CardDescription>
              </div>
              <EstimatedModelBadge />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-border-light bg-surface-subtle text-xs font-bold text-ink-secondary">
                    <th className="px-4 py-2.5 text-left">Nivel</th>
                    <th className="px-4 py-2.5 text-left">Rango</th>
                    <th className="px-4 py-2.5 text-right">Superficie (ha)</th>
                    <th className="px-4 py-2.5 text-right">Porcentaje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light">
                  {stats.map((row) => (
                    <tr key={row.nivel} className="hover:bg-surface-subtle/60">
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <span className="inline-flex items-center gap-2 font-semibold text-ink-primary">
                          <span
                            className="inline-block h-3.5 w-3.5 shrink-0 rounded-sm border border-ink-primary/30"
                            style={{ backgroundColor: row.color }}
                            aria-hidden="true"
                          />
                          {row.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ink-secondary">
                        {row.rango}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono font-bold text-ink-primary">
                        {formatNumber(row.areaHa, 2)} ha
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-ink-secondary">
                        {formatNumber(row.porcentaje, 1)} %
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border-subtle bg-surface-subtle/80 text-xs font-bold text-ink-primary">
                    <td className="px-4 py-2.5" colSpan={2}>
                      Total parcela activa
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      {formatNumber(totalAreaHa, 2)} ha
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">100.0 %</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-4 w-4 text-hydro" aria-hidden="true" />
                  Superficie afectada por clase (ha)
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Reclasificación interactiva en tiempo real según umbrales de{' '}
                  {tipo === 'flood' ? 'inundación' : 'erosión hídrica'}.
                </CardDescription>
              </div>
              <EstimatedModelBadge />
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={265}>
              <BarChart data={stats} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis unit=" ha" tick={{ fontSize: 11, fill: '#475569' }} width={58} />
                <Tooltip
                  contentStyle={RECHARTS_TOOLTIP_STYLE}
                  formatter={(v) => [`${formatNumber(Number(v ?? 0), 2)} ha`, 'Superficie']}
                />
                <Bar dataKey="areaHa" name="Superficie (ha)" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {stats.map((entry) => (
                    <Cell key={entry.nivel} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Listas inferiores: Puntos de desbordamiento y Parcelas colindantes afectadas */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-status-error" aria-hidden="true" />
              Puntos de desbordamiento ({overflowPoints.length})
            </CardTitle>
            <CardDescription>
              Sitios críticos donde el escurrimiento rebasa cauces, surcos o micro-depresiones.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {overflowPoints.length === 0 ? (
              <EmptyState
                title="Sin puntos de desbordamiento detectados"
                description="No se identificaron puntos críticos para la simulación seleccionada."
              />
            ) : (
              overflowPoints.map((pt) => (
                <div
                  key={pt.id}
                  className="rounded-md border border-border-light bg-surface-bg p-3.5 transition-colors hover:border-border-interactive"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            pt.severidad === 'muy_alto'
                              ? 'error'
                              : pt.severidad === 'alto'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {pt.severidad === 'muy_alto'
                            ? 'Muy alto'
                            : pt.severidad === 'alto'
                              ? 'Alto'
                              : 'Moderado'}
                        </Badge>
                        <span className="text-xs font-bold text-ink-primary">{pt.nombre}</span>
                      </div>
                      <p className="text-xs text-ink-secondary">{pt.ubicacion}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onLocatePoint(pt.coordenadas)}
                    >
                      <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                      Ubicar
                    </Button>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{pt.descripcion}</p>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-border-light pt-2 font-mono text-[11px] text-ink-primary">
                    <span>
                      Nivel: {formatNumber(pt.valorEstimado, 1)} {unidad}
                    </span>
                    <span>Caudal: {formatNumber(pt.caudalDesborde_m3s, 3)} m³/s</span>
                    <span className="text-ink-secondary">
                      {pt.coordenadas[1].toFixed(4)}°, {pt.coordenadas[0].toFixed(4)}°
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPinned className="h-4 w-4 text-hydro" aria-hidden="true" />
              Parcelas colindantes afectadas ({neighborParcels.length})
            </CardTitle>
            <CardDescription>
              Predios vecinos aguas abajo o laterales con posible afectación por escurrimiento o
              arrastre de sedimentos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {neighborParcels.length === 0 ? (
              <EmptyState
                title="Sin afectación a colindantes"
                description="No se estiman descargas significativas hacia parcelas vecinas."
              />
            ) : (
              neighborParcels.map((np) => {
                const lvlMeta = RISK_LEVEL_MAP[np.nivelRiesgo];
                return (
                  <div
                    key={np.id}
                    className="rounded-md border border-border-light bg-surface-bg p-3.5 transition-colors hover:border-border-interactive"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={
                              np.nivelRiesgo === 'muy_alto'
                                ? 'error'
                                : np.nivelRiesgo === 'alto' || np.nivelRiesgo === 'moderado'
                                  ? 'warning'
                                  : 'success'
                            }
                          >
                            {lvlMeta.label}
                          </Badge>
                          <span className="text-xs font-bold text-ink-primary">{np.nombre}</span>
                        </div>
                        <p className="text-xs text-ink-secondary">
                          Orientación: {np.orientacion} · Superficie estimada:{' '}
                          <strong className="font-mono text-ink-primary">
                            {formatNumber(np.superficieAfectada_ha, 2)} ha
                          </strong>
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onLocatePoint(np.centro)}
                      >
                        <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                        Ubicar
                      </Button>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                      {np.observacion}
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function HighRiskAlertBanner({
  tipo,
  highAreaHa,
  highPercent,
  veryHighAreaHa,
}: {
  tipo: RiskType;
  highAreaHa: number;
  highPercent: number;
  veryHighAreaHa: number;
}) {
  if (highAreaHa <= 0) return null;
  const labelTipo = tipo === 'flood' ? 'inundación y encharcamiento' : 'erosión hídrica';

  return (
    <div
      role="alert"
      className="flex flex-wrap items-start gap-3 rounded-md border border-[#DC2626] bg-status-error-bg px-4 py-3 text-sm text-status-error"
    >
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">
          Alerta de riesgo Alto / Muy alto por {labelTipo}: {formatNumber(highAreaHa, 2)} ha (
          {formatNumber(highPercent, 1)} % de la parcela)
        </p>
        <p className="mt-0.5 text-xs text-ink-primary">
          {veryHighAreaHa > 0
            ? `Se estiman ${formatNumber(veryHighAreaHa, 2)} ha en nivel Muy alto. `
            : ''}
          Se recomienda revisar obras de drenaje, surcos en contorno o barreras de retención antes
          de eventos de lluvia intensa.
        </p>
      </div>
    </div>
  );
}

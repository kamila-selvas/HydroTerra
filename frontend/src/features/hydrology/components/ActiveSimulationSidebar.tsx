import { useNavigate } from 'react-router-dom';
import { Activity, ArrowUpRight, Layers, MapPinned, SlidersHorizontal } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Select } from '@/shared/components/FormControls';
import { ScientificLegend } from '@/shared/components/ScientificLegend';
import { EmptyState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import type { Parcel } from '@/shared/types/domain.types';
import { formatDateTime, formatNumber } from '@/shared/utils/formatters';
import { etiquetaMetodo } from '../lib/hydrology';
import type { SimulationRecord, ThematicLayerResponse } from '../types';
import { EstimatedModelBadge } from './SimulationNotice';

interface ActiveSimulationSidebarProps {
  activeParcel: Parcel | null;
  activeSimulation: SimulationRecord | null;
  availableSimulations: SimulationRecord[];
  layerData: ThematicLayerResponse | null;
  isLoadingSimulation: boolean;
  isLoadingLayers: boolean;
  canSimulate: boolean;
  onSelectSimulation: (simulationId: string) => void;
}

export function ActiveSimulationSidebar({
  activeParcel,
  activeSimulation,
  availableSimulations,
  layerData,
  isLoadingSimulation,
  isLoadingLayers,
  canSimulate,
  onSelectSimulation,
}: ActiveSimulationSidebarProps) {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      {/* Bloque 1: Simulación activa vinculada con /simulacion */}
      <section
        aria-label="Simulación activa"
        className="space-y-3 rounded-md border border-border-subtle bg-surface-card p-4 shadow-sm"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-hydro">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              Simulación activa
            </div>
            <h2 className="mt-0.5 text-sm font-bold text-ink-primary">
              {activeParcel?.name ?? 'Sin parcela activa'}
            </h2>
          </div>
          <EstimatedModelBadge />
        </div>

        {isLoadingSimulation ? (
          <LoadingSkeleton rows={4} />
        ) : !activeSimulation ? (
          <EmptyState
            title="Sin simulación registrada"
            description="Ejecuta una simulación hidrológica para asociar capas de escurrimiento y caudal pico."
            action={
              <Button variant="primary" size="sm" onClick={() => navigate('/simulacion')}>
                Ir a Simulación
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            }
          />
        ) : (
          <>
            {availableSimulations.length > 1 && (
              <div className="space-y-1">
                <label
                  htmlFor="map-active-sim-select"
                  className="block text-[11px] font-semibold text-ink-secondary"
                >
                  Cambiar simulación cargada:
                </label>
                <Select
                  id="map-active-sim-select"
                  value={activeSimulation.id}
                  onChange={(e) => onSelectSimulation(e.target.value)}
                  className="min-h-[34px] py-1 text-xs"
                >
                  {availableSimulations.map((sim) => (
                    <option key={sim.id} value={sim.id}>
                      {etiquetaMetodo(sim.parametros.metodo)} · P=
                      {formatNumber(sim.parametros.precipitacion_mm, 0)} mm · Q=
                      {formatNumber(sim.laminaEscurrida_mm, 1)} mm ({formatDateTime(sim.fecha)})
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge variant="hydro">{etiquetaMetodo(activeSimulation.parametros.metodo)}</Badge>
              <span className="text-ink-secondary">{formatDateTime(activeSimulation.fecha)}</span>
            </div>

            {/* Resumen numérico de la simulación activa */}
            <div className="grid grid-cols-2 gap-2">
              <MetricTile
                label="Lámina Q"
                value={`${formatNumber(activeSimulation.laminaEscurrida_mm, 2)} mm`}
                accent="hydro"
              />
              <MetricTile
                label="Caudal pico Qp"
                value={`${formatNumber(activeSimulation.caudalPico_m3s, 3)} m³/s`}
              />
              <MetricTile
                label="Vol. escurrido"
                value={`${formatNumber(activeSimulation.volumenEscurrido_m3, 0)} m³`}
              />
              <MetricTile
                label="Vol. infiltrado"
                value={`${formatNumber(activeSimulation.volumenInfiltrado_m3, 0)} m³`}
              />
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 rounded border border-border-light bg-surface-subtle px-2.5 py-2 text-[11.5px] text-ink-secondary">
              <span>
                P:{' '}
                <strong className="text-ink-primary">
                  {formatNumber(activeSimulation.parametros.precipitacion_mm, 1)} mm
                </strong>
              </span>
              <span>
                I:{' '}
                <strong className="text-ink-primary">
                  {formatNumber(activeSimulation.parametros.intensidad_mmh, 1)} mm/h
                </strong>
              </span>
              <span>
                CN: <strong className="text-ink-primary">{activeSimulation.parametros.cn}</strong>
              </span>
              <span>
                C:{' '}
                <strong className="text-ink-primary">
                  {formatNumber(activeSimulation.parametros.coeficienteC, 2)}
                </strong>
              </span>
              <span>
                Área:{' '}
                <strong className="text-ink-primary">
                  {formatNumber(activeSimulation.parametros.area_ha, 2)} ha
                </strong>
              </span>
            </div>

            <Button
              variant={canSimulate ? 'primary' : 'outline'}
              size="sm"
              className="w-full"
              onClick={() => navigate('/simulacion')}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              {canSimulate ? 'Configurar nueva simulación' : 'Ver detalle en Simulación'}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </>
        )}
      </section>

      {/* Bloque 2: Leyenda dinámica y estadísticas de la variable seleccionada */}
      <section aria-label="Leyenda y estadísticas de capa temática" className="space-y-3">
        {isLoadingLayers && !layerData ? (
          <LoadingSkeleton rows={5} />
        ) : layerData ? (
          <>
            <ScientificLegend
              title={layerData.variableLabel}
              unit={layerData.unidad}
              items={layerData.legend}
            />

            <div className="rounded-md border border-border-subtle bg-surface-card p-3.5 text-xs shadow-sm">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wide text-ink-primary">
                <Layers className="h-3.5 w-3.5 text-hydro" aria-hidden="true" />
                Resumen de la capa
              </div>
              <p className="mt-1.5 leading-relaxed text-ink-secondary">{layerData.descripcion}</p>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded border border-border-light bg-surface-subtle p-2">
                  <div className="text-[10.5px] font-semibold uppercase text-ink-secondary">Mín</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-ink-primary">
                    {formatNumber(layerData.stats.min, 1)}
                  </div>
                </div>
                <div className="rounded border border-border-light bg-surface-subtle p-2">
                  <div className="text-[10.5px] font-semibold uppercase text-ink-secondary">Media</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-hydro">
                    {formatNumber(layerData.stats.mean, 1)}
                  </div>
                </div>
                <div className="rounded border border-border-light bg-surface-subtle p-2">
                  <div className="text-[10.5px] font-semibold uppercase text-ink-secondary">Máx</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-ink-primary">
                    {formatNumber(layerData.stats.max, 1)}
                  </div>
                </div>
              </div>

              <div className="mt-2.5 space-y-1 border-t border-border-light pt-2 text-[11px] text-ink-secondary">
                <div className="flex items-center justify-between">
                  <span>Rutas de flujo (GeoJSON):</span>
                  <strong className="text-ink-primary">
                    {layerData.stats.rutasPrincipales} principales / {layerData.stats.rutasTotales}{' '}
                    totales
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1">
                    <MapPinned className="h-3 w-3 text-hydro" aria-hidden="true" />
                    BBox raster (PNG):
                  </span>
                  <span className="truncate font-mono text-[10.5px] text-ink-primary">
                    {layerData.bbox.map((v) => v.toFixed(4)).join(', ')}
                  </span>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </section>

      <p className="rounded border border-[#D97706] bg-status-warning-bg px-3 py-2 text-[11.5px] leading-relaxed text-status-warning">
        Los resultados son estimaciones; su precisión depende del DEM, la lluvia, el suelo y la
        cobertura.
      </p>
    </div>
  );
}

function MetricTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: 'hydro';
}) {
  return (
    <div className="rounded border border-border-light bg-surface-bg px-2.5 py-2">
      <div className="text-[10.5px] font-bold uppercase tracking-wide text-ink-secondary">
        {label}
      </div>
      <div
        className={
          accent === 'hydro'
            ? 'mt-0.5 font-mono text-sm font-extrabold text-hydro'
            : 'mt-0.5 font-mono text-sm font-extrabold text-ink-primary'
        }
      >
        {value}
      </div>
    </div>
  );
}

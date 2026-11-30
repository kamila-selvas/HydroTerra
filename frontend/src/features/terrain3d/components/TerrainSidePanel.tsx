import { useState } from 'react';
import {
  BarChart3,
  Database,
  Layers,
  MapPin,
  Mountain,
  Upload,
  Waves,
  X,
} from 'lucide-react';
import { Badge, ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import type { Parcel } from '@/shared/types/domain.types';
import type {
  DemFileValidationResult,
  DemMeshDataset,
  HydrologyOverlayContract,
  TerrainLayerVisibilityState,
  TerrainSurfaceMode,
  TopographicAnalysisDataset,
} from '@/features/terrain3d/types/terrain.types';
import type { TerrainOverlayKey } from '@/features/terrain3d/hooks/useTerrainViewportStore';
import { LayerControlList } from '@/features/terrain3d/components/LayerControlList';
import { ElevationProfileChart } from '@/features/terrain3d/components/ElevationProfileChart';
import { cn } from '@/shared/utils/cn';

type SideTab = 'layers' | 'analysis' | 'metadata';

interface TerrainSidePanelProps {
  parcel: Parcel;
  dem: DemMeshDataset;
  analysis: TopographicAnalysisDataset;
  layers: TerrainLayerVisibilityState;
  selectedRouteId: string | null;
  canUploadDem: boolean;
  lastValidatedDemFile: DemFileValidationResult | null;
  hydrologyContract?: HydrologyOverlayContract;
  onChangeSurfaceMode: (mode: TerrainSurfaceMode) => void;
  onChangeSurfaceOpacity: (opacity: number) => void;
  onToggleLayer: (key: TerrainOverlayKey) => void;
  onChangeLayerOpacity: (key: TerrainOverlayKey, opacity: number) => void;
  onSelectRoute: (routeId: string) => void;
  onFocusLonLat: (lon: number, lat: number) => void;
  onOpenDemModal: () => void;
  onCloseMobile?: () => void;
}

const TABS: Array<{ id: SideTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'layers', label: 'Capas', icon: Layers },
  { id: 'analysis', label: 'Análisis', icon: BarChart3 },
  { id: 'metadata', label: 'DEM', icon: Database },
];

export function TerrainSidePanel({
  parcel,
  dem,
  analysis,
  layers,
  selectedRouteId,
  canUploadDem,
  lastValidatedDemFile,
  hydrologyContract,
  onChangeSurfaceMode,
  onChangeSurfaceOpacity,
  onToggleLayer,
  onChangeLayerOpacity,
  onSelectRoute,
  onFocusLonLat,
  onOpenDemModal,
  onCloseMobile,
}: TerrainSidePanelProps) {
  const [activeTab, setActiveTab] = useState<SideTab>('layers');

  return (
    <aside
      aria-label="Panel de capas, análisis topográfico y metadatos DEM"
      className="flex h-full w-full flex-col bg-surface-card"
    >
      {/* Cabecera del panel con pestañas */}
      <div className="flex shrink-0 items-center justify-between border-b border-border-subtle px-3 py-2">
        <div role="tablist" aria-label="Secciones de análisis topográfico" className="flex flex-1 gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`terrain-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`terrain-tabpanel-${tab.id}`}
                data-testid={`terrain-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-bold transition-colors',
                  selected
                    ? 'bg-brand-forest text-white'
                    : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar panel de capas y análisis"
            className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded border border-border-subtle text-ink-primary hover:bg-surface-subtle xl:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Cuerpo desplazable */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {activeTab === 'layers' && (
          <div id="terrain-tabpanel-layers" role="tabpanel" aria-labelledby="terrain-tab-layers">
            <LayerControlList
              layers={layers}
              hydrologyContract={hydrologyContract}
              onChangeSurfaceMode={onChangeSurfaceMode}
              onChangeSurfaceOpacity={onChangeSurfaceOpacity}
              onToggleLayer={onToggleLayer}
              onChangeLayerOpacity={onChangeLayerOpacity}
            />
          </div>
        )}

        {activeTab === 'analysis' && (
          <div
            id="terrain-tabpanel-analysis"
            role="tabpanel"
            aria-labelledby="terrain-tab-analysis"
            className="space-y-4"
          >
            {/* Estadísticas básicas del relieve (RF-02) */}
            <section aria-labelledby="relief-stats-heading">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3
                  id="relief-stats-heading"
                  className="text-xs font-bold uppercase tracking-wider text-ink-primary"
                >
                  Estadísticas del relieve
                </h3>
                <ProvenanceBadge provenance={dem.metadata.provenance} isDemo={dem.metadata.isDemoData} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <StatMiniCard
                  label="Elevación mín."
                  value={`${dem.stats.minElevationM.toFixed(1)} m`}
                  sub="m s.n.m."
                />
                <StatMiniCard
                  label="Elevación máx."
                  value={`${dem.stats.maxElevationM.toFixed(1)} m`}
                  sub="m s.n.m."
                />
                <StatMiniCard
                  label="Desnivel total"
                  value={`${dem.stats.reliefDeltaM.toFixed(1)} m`}
                  sub={`Media ${dem.stats.meanElevationM.toFixed(1)} m`}
                />
                <StatMiniCard
                  label="Pendiente media"
                  value={`${dem.stats.meanSlopePct.toFixed(1)} %`}
                  sub={`Máx. ${dem.stats.maxSlopePct.toFixed(1)} %`}
                />
              </div>
            </section>

            {/* Distribución de pendientes (RF-05) */}
            <section
              aria-labelledby="slope-dist-heading"
              className="rounded-md border border-border-subtle bg-surface-card p-3"
            >
              <h4
                id="slope-dist-heading"
                className="text-xs font-bold uppercase tracking-wider text-ink-primary"
              >
                Distribución de pendientes (demo)
              </h4>
              <ul className="mt-2.5 space-y-2">
                {analysis.slopeDistribution.map((cls) => (
                  <li key={cls.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink-primary">
                        {cls.label}{' '}
                        <span className="font-mono text-[11px] font-normal text-ink-secondary">
                          ({cls.rangePct})
                        </span>
                      </span>
                      <span className="font-mono text-xs font-bold text-ink-primary">
                        {cls.areaSharePct.toFixed(1)} %
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full border border-ink-primary/20"
                        style={{
                          width: `${Math.min(100, Math.max(2, cls.areaSharePct))}%`,
                          backgroundColor: cls.color,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Perfil altitudinal SVG */}
            <ElevationProfileChart
              routes={analysis.runoffRoutes}
              selectedRouteId={selectedRouteId}
              onSelectRoute={onSelectRoute}
            />

            {/* Zonas de convergencia hídrica (RF-05) */}
            <section aria-labelledby="convergence-list-heading">
              <div className="mb-2 flex items-center gap-1.5">
                <Waves className="h-3.5 w-3.5 text-hydro" aria-hidden="true" />
                <h4
                  id="convergence-list-heading"
                  className="text-xs font-bold uppercase tracking-wider text-ink-primary"
                >
                  Zonas de convergencia ({analysis.convergenceZones.length})
                </h4>
              </div>
              <ul className="space-y-1.5">
                {analysis.convergenceZones.map((zone) => (
                  <li key={zone.id}>
                    <button
                      type="button"
                      onClick={() => onFocusLonLat(zone.center[0], zone.center[1])}
                      className="flex w-full items-start justify-between gap-2 rounded border border-border-subtle bg-surface-card p-2.5 text-left transition-colors hover:border-hydro hover:bg-hydro-tint/40"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-ink-primary">
                          {zone.label}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-ink-secondary">
                          {zone.elevationM.toFixed(1)} m · {zone.contributingRoutes} aportes · ~
                          {zone.estimatedAreaM2} m²
                        </div>
                      </div>
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-hydro" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Depresiones y zonas altas/bajas (RF-02) */}
            <section aria-labelledby="depressions-list-heading">
              <div className="mb-2 flex items-center gap-1.5">
                <Mountain className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
                <h4
                  id="depressions-list-heading"
                  className="text-xs font-bold uppercase tracking-wider text-ink-primary"
                >
                  Depresiones y zonas notables
                </h4>
              </div>
              <ul className="space-y-1.5">
                {analysis.depressions.map((dep) => (
                  <li key={dep.id}>
                    <button
                      type="button"
                      onClick={() => onFocusLonLat(dep.center[0], dep.center[1])}
                      className="flex w-full items-start justify-between gap-2 rounded border border-border-subtle bg-surface-card p-2.5 text-left transition-colors hover:border-[#6D28D9] hover:bg-[#F5F3FF]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-ink-primary">{dep.label}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-ink-secondary">
                          Prof. rel. {dep.depthMeters.toFixed(1)} m · Mín.{' '}
                          {dep.minElevationM.toFixed(1)} m
                        </div>
                      </div>
                      <Badge variant="neutral" className="shrink-0 px-1.5 py-0 text-[10px]">
                        Depresión
                      </Badge>
                    </button>
                  </li>
                ))}
                {[...analysis.highZones, ...analysis.lowZones].map((z) => (
                  <li key={z.id}>
                    <button
                      type="button"
                      onClick={() => onFocusLonLat(z.center[0], z.center[1])}
                      className="flex w-full items-start justify-between gap-2 rounded border border-border-subtle bg-surface-card p-2.5 text-left transition-colors hover:border-brand-forest hover:bg-brand-tint/40"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-ink-primary">{z.label}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-ink-secondary">
                          {z.elevationM.toFixed(1)} m s.n.m. · ~{z.estimatedAreaM2} m²
                        </div>
                      </div>
                      <Badge
                        variant={z.kind === 'high' ? 'warning' : 'hydro'}
                        className="shrink-0 px-1.5 py-0 text-[10px]"
                      >
                        {z.kind === 'high' ? 'Zona alta' : 'Zona baja'}
                      </Badge>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {activeTab === 'metadata' && (
          <div
            id="terrain-tabpanel-metadata"
            role="tabpanel"
            aria-labelledby="terrain-tab-metadata"
            className="space-y-4"
          >
            <section className="rounded-md border border-border-subtle bg-surface-card p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-ink-primary">
                    Metadatos del DEM activo
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-secondary">{parcel.name}</p>
                </div>
                <ProvenanceBadge provenance={dem.metadata.provenance} isDemo={dem.metadata.isDemoData} />
              </div>

              <dl className="mt-3 divide-y divide-border-light text-xs">
                <MetaRow label="ID de parcela" value={dem.metadata.parcelId} mono />
                <MetaRow label="Fuente activa" value={dem.metadata.sourceName} />
                <MetaRow label="Sistema de referencia (CRS)" value={dem.metadata.crs} mono />
                <MetaRow
                  label="Resolución espacial"
                  value={`${dem.metadata.resolutionMeters} ${dem.metadata.units.resolution}`}
                  mono
                />
                <MetaRow
                  label="Dimensiones de grilla"
                  value={`${dem.metadata.rows} × ${dem.metadata.cols} celdas`}
                  mono
                />
                <MetaRow
                  label="Valor NoData"
                  value={dem.metadata.noDataValue !== null ? String(dem.metadata.noDataValue) : 'Ninguno'}
                  mono
                />
                <MetaRow
                  label="Celdas válidas / NoData"
                  value={`${dem.stats.validCellCount} / ${dem.stats.noDataCellCount}`}
                  mono
                />
                <MetaRow
                  label="Unidades científicas"
                  value={`${dem.metadata.units.elevation}, ${dem.metadata.units.slopePercent}, ${dem.metadata.units.slopeDegrees}`}
                  mono
                />
                <MetaRow
                  label="Límites (bbox)"
                  value={dem.metadata.bounds.map((n) => n.toFixed(4)).join(', ')}
                  mono
                />
              </dl>

              <p className="mt-3 rounded border border-[#D97706] bg-status-warning-bg p-2.5 text-[11.5px] leading-relaxed text-status-warning">
                {dem.metadata.provenanceNote}
              </p>
            </section>

            {/* Estado de archivo validado localmente */}
            {lastValidatedDemFile && (
              <section className="rounded-md border border-hydro bg-hydro-tint/40 p-3 text-xs">
                <div className="font-bold text-ink-primary">Último archivo DEM validado en cliente</div>
                <div className="mt-1 font-mono text-[11.5px] text-ink-primary">
                  {lastValidatedDemFile.fileName} ({(lastValidatedDemFile.fileSizeBytes / 1024).toFixed(1)} KB)
                </div>
                <div className="mt-1 text-[11.5px] text-ink-secondary">
                  Estado: <strong>Formato válido en navegador — Sin procesamiento backend.</strong>
                </div>
              </section>
            )}

            {canUploadDem ? (
              <Button variant="primary" size="sm" className="w-full" onClick={onOpenDemModal}>
                <Upload className="h-4 w-4" aria-hidden="true" />
                Validar / preparar carga de DEM
              </Button>
            ) : (
              <p className="rounded border border-border-subtle bg-surface-bg p-2.5 text-xs text-ink-secondary">
                Modo solo lectura: la carga de modelos DEM está reservada para los roles de{' '}
                <strong className="text-ink-primary">Administrador</strong> y{' '}
                <strong className="text-ink-primary">Analista hidrológico</strong>.
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

function StatMiniCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded border border-border-subtle bg-surface-bg px-2.5 py-2">
      <div className="text-[11px] font-semibold text-ink-secondary">{label}</div>
      <div className="mt-0.5 font-mono text-base font-extrabold text-ink-primary">{value}</div>
      <div className="text-[10.5px] text-ink-secondary">{sub}</div>
    </div>
  );
}

function MetaRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-2 py-1.5">
      <dt className="font-semibold text-ink-secondary">{label}</dt>
      <dd className={cn('text-right text-ink-primary break-all', mono && 'font-mono text-[11px]')}>
        {value}
      </dd>
    </div>
  );
}

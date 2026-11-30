import { useEffect, useMemo, useRef, useState } from 'react';
import { PanelRightClose, PanelRightOpen, Waves, X } from 'lucide-react';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { Button } from '@/shared/components/Button';
import {
  DemoModeBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { useUserRole } from '@/shared/hooks/useUserRole';
import { useUiStore } from '@/shared/stores/useUiStore';
import { cn } from '@/shared/utils/cn';
import { formatNumber } from '@/shared/utils/formatters';
import { ActiveSimulationSidebar } from '../components/ActiveSimulationSidebar';
import {
  HydrologicalThematicMap,
  type MapCanvasHandle,
} from '../components/HydrologicalThematicMap';
import { MapExportMenu } from '../components/MapExportMenu';
import { EstimatedModelBadge } from '../components/SimulationNotice';
import { useActiveSimulationStore } from '../hooks/useActiveSimulationStore';
import { useSimulationsHistory, useThematicLayers } from '../hooks/useHydrology';
import { etiquetaMetodo } from '../lib/hydrology';
import { THEMATIC_VARIABLE_LIST } from '../lib/thematicLayers';
import type { ThematicVariable } from '../types';

export function HydrologicalMapsPage() {
  const { isAdmin, isAnalyst } = useUserRole();
  const canSimulate = isAdmin || isAnalyst;

  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const mapBaseLayer = useUiStore((s) => s.mapBaseLayer);
  const setMapBaseLayer = useUiStore((s) => s.setMapBaseLayer);

  const storedSimulationId = useActiveSimulationStore((s) => s.activeSimulationId);
  const setStoredSimulationId = useActiveSimulationStore((s) => s.setActiveSimulationId);

  const [variable, setVariable] = useState<ThematicVariable>('runoff_level');
  const [opacity, setOpacity] = useState<number>(0.78);
  const [showRaster, setShowRaster] = useState<boolean>(true);
  const [showFlowPaths, setShowFlowPaths] = useState<boolean>(true);
  const [onlyMainRoutes, setOnlyMainRoutes] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const mapHandleRef = useRef<MapCanvasHandle | null>(null);

  const {
    data: parcels = [],
    isLoading: loadingParcels,
    isError: errorParcels,
    refetch: refetchParcels,
  } = useParcelsQuery();

  const {
    data: history = [],
    isLoading: loadingHistory,
  } = useSimulationsHistory();

  const activeParcel = useMemo(
    () => parcels.find((p) => p.id === activeParcelId) ?? parcels[0] ?? null,
    [parcels, activeParcelId],
  );

  const parcelSimulations = useMemo(() => {
    if (!activeParcel) return history;
    const matches = history.filter((sim) => sim.parcelaId === activeParcel.id);
    return matches.length > 0 ? matches : history;
  }, [history, activeParcel]);

  const activeSimulation = useMemo(() => {
    if (parcelSimulations.length === 0) return null;
    if (storedSimulationId) {
      const matchInParcel = parcelSimulations.find((s) => s.id === storedSimulationId);
      if (matchInParcel) return matchInParcel;
    }
    return parcelSimulations[0];
  }, [parcelSimulations, storedSimulationId]);

  useEffect(() => {
    if (activeSimulation && activeSimulation.id !== storedSimulationId) {
      setStoredSimulationId(activeSimulation.id);
    }
  }, [activeSimulation, storedSimulationId, setStoredSimulationId]);

  const {
    data: layerData = null,
    isLoading: loadingLayers,
    isFetching: fetchingLayers,
    isError: errorLayers,
    error: layersErrorObj,
    refetch: refetchLayers,
  } = useThematicLayers(activeParcel?.id ?? null, variable, activeSimulation?.id ?? null);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-bg">
      {/* Cabecera compacta + selector de variable temática */}
      <div className="shrink-0 space-y-2.5 border-b border-border-subtle bg-surface-card px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink-primary sm:text-xl">
              <Waves className="h-5 w-5 shrink-0 text-hydro" aria-hidden="true" />
              Mapas Hidrológicos Temáticos
            </h1>
            <EstimatedModelBadge />
          </div>

          <div className="flex items-center gap-2">
            <MapExportMenu
              disabled={!layerData || !activeParcel}
              getExportOptions={() => {
                if (!layerData || !activeParcel) return null;
                return {
                  getCanvas: () => mapHandleRef.current?.getCanvas() ?? null,
                  filenameBase: `mapa-${layerData.variable}-${activeParcel.referenceCode}`,
                  title: `Mapa Hidrológico · ${layerData.variableLabel}`,
                  subtitle: `${activeParcel.municipality}, Chiapas (${formatNumber(activeParcel.areaHa, 2)} ha)`,
                  parcelName: activeParcel.name,
                  simulationSummary: activeSimulation
                    ? `Simulación activa: ${etiquetaMetodo(activeSimulation.parametros.metodo)} · P=${formatNumber(activeSimulation.parametros.precipitacion_mm, 1)} mm · Q=${formatNumber(activeSimulation.laminaEscurrida_mm, 2)} mm · Qp=${formatNumber(activeSimulation.caudalPico_m3s, 3)} m³/s`
                    : undefined,
                  legendTitle: layerData.variableLabel,
                  legendUnit: layerData.unidad,
                  legendItems: layerData.legend,
                  statsRows: [
                    { label: 'Valor mínimo', value: `${formatNumber(layerData.stats.min, 1)} ${layerData.unidad}` },
                    { label: 'Valor medio', value: `${formatNumber(layerData.stats.mean, 1)} ${layerData.unidad}` },
                    { label: 'Valor máximo', value: `${formatNumber(layerData.stats.max, 1)} ${layerData.unidad}` },
                    {
                      label: 'Rutas principales',
                      value: `${layerData.stats.rutasPrincipales} / ${layerData.stats.rutasTotales}`,
                    },
                    { label: 'Área parcela', value: `${formatNumber(activeParcel.areaHa, 2)} ha` },
                  ],
                };
              }}
            />

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-expanded={sidebarOpen}
              aria-controls="hydro-maps-sidebar"
            >
              {sidebarOpen ? (
                <>
                  <PanelRightClose className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Ocultar panel</span>
                </>
              ) : (
                <>
                  <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Simulación y leyenda</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Selector de las 5 variables temáticas */}
        <div
          role="radiogroup"
          aria-label="Selector de variable hidrológica"
          className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap"
        >
          {THEMATIC_VARIABLE_LIST.map((item) => {
            const selected = variable === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setVariable(item.key)}
                className={cn(
                  'whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors',
                  selected
                    ? 'border-brand-secondary bg-brand-secondary text-white shadow-sm'
                    : 'border-border-subtle bg-surface-subtle text-ink-primary hover:border-border-interactive hover:bg-surface-card',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <DemoModeBanner message="Capas raster PNG + BBox y rutas de flujo GeoJSON generadas localmente para validar la integración con GET /api/v1/simulations/{id}/layers." />
      </div>

      {/* Contenido principal: Mapa MapLibre GL JS + Panel lateral */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {loadingParcels ? (
          <div className="flex-1 overflow-y-auto p-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : errorParcels ? (
          <div className="flex-1 overflow-y-auto p-6">
            <ErrorState
              title="No se pudo cargar el catastro de parcelas"
              description="Intenta recargar las parcelas para visualizar sus mapas temáticos."
              onRetry={() => void refetchParcels()}
            />
          </div>
        ) : !activeParcel ? (
          <div className="flex-1 overflow-y-auto p-6">
            <EmptyState
              title="Sin parcela activa seleccionada"
              description="Selecciona una parcela en la barra superior para consultar los mapas hidrológicos temáticos."
            />
          </div>
        ) : errorLayers ? (
          <div className="flex-1 overflow-y-auto p-6">
            <ErrorState
              title="No se pudieron cargar las capas hidrológicas"
              description={
                layersErrorObj instanceof Error
                  ? layersErrorObj.message
                  : 'Ocurrió un problema al generar las capas temáticas de la simulación.'
              }
              onRetry={() => void refetchLayers()}
            />
          </div>
        ) : (
          <HydrologicalThematicMap
            ref={mapHandleRef}
            layerData={layerData}
            isFetching={loadingLayers || fetchingLayers}
            mapBaseLayer={mapBaseLayer}
            onBaseLayerChange={setMapBaseLayer}
            opacity={opacity}
            onOpacityChange={setOpacity}
            showRaster={showRaster}
            onToggleRaster={() => setShowRaster((v) => !v)}
            showFlowPaths={showFlowPaths}
            onToggleFlowPaths={() => setShowFlowPaths((v) => !v)}
            onlyMainRoutes={onlyMainRoutes}
            onToggleOnlyMainRoutes={() => setOnlyMainRoutes((v) => !v)}
          />
        )}

        {/* Panel lateral contextual: Simulación activa + Leyenda científica dinámica */}
        {sidebarOpen && (
          <aside
            id="hydro-maps-sidebar"
            aria-label="Panel lateral de simulación activa y leyenda"
            className="fixed inset-x-0 bottom-0 top-[20%] z-30 flex flex-col overflow-y-auto rounded-t-xl border-t-2 border-brand-forest bg-surface-bg p-4 shadow-xl lg:static lg:inset-auto lg:w-[360px] lg:shrink-0 lg:rounded-none lg:border-l lg:border-t-0 lg:border-border-subtle lg:shadow-none xl:w-[390px]"
          >
            <div className="mb-3 flex items-center justify-between border-b border-border-light pb-2 lg:hidden">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Simulación activa y leyenda
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(false)}
                aria-label="Cerrar panel lateral"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <ActiveSimulationSidebar
              activeParcel={activeParcel}
              activeSimulation={activeSimulation}
              availableSimulations={parcelSimulations}
              layerData={layerData}
              isLoadingSimulation={loadingHistory}
              isLoadingLayers={loadingLayers || fetchingLayers}
              canSimulate={canSimulate}
              onSelectSimulation={(id) => setStoredSimulationId(id)}
            />
          </aside>
        )}
      </div>
    </div>
  );
}

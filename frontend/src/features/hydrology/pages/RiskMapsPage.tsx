import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowUpRight, Droplets, Mountain, ShieldAlert } from 'lucide-react';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Select } from '@/shared/components/FormControls';
import { ScientificLegend } from '@/shared/components/ScientificLegend';
import {
  DemoModeBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { Tabs, TabsList, TabsTrigger } from '@/shared/components/Tabs';
import { useUserRole } from '@/shared/hooks/useUserRole';
import { useUiStore } from '@/shared/stores/useUiStore';
import { formatDateTime, formatNumber } from '@/shared/utils/formatters';
import { MapExportMenu } from '../components/MapExportMenu';
import {
  HighRiskAlertBanner,
  RiskStatsAndLists,
} from '../components/RiskStatsAndLists';
import { RiskThresholdsPanel } from '../components/RiskThresholdsPanel';
import { RiskZonesMap, type RiskMapHandle } from '../components/RiskZonesMap';
import {
  EstimatedModelBadge,
  SimulationDisclaimerBanner,
} from '../components/SimulationNotice';
import { useActiveSimulationStore } from '../hooks/useActiveSimulationStore';
import { useRiskMaps, useSimulationsHistory } from '../hooks/useHydrology';
import { etiquetaMetodo } from '../lib/hydrology';
import {
  buildRiskLegend,
  computeRiskStats,
  reclassifyRiskZones,
  RISK_TYPE_META,
} from '../lib/riskMaps';
import type { RiskThresholds, RiskType } from '../types';

export function RiskMapsPage() {
  const navigate = useNavigate();
  const { isAdmin, isAnalyst } = useUserRole();
  const canSimulate = isAdmin || isAnalyst;

  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const mapBaseLayer = useUiStore((s) => s.mapBaseLayer);
  const setMapBaseLayer = useUiStore((s) => s.setMapBaseLayer);

  const storedSimulationId = useActiveSimulationStore((s) => s.activeSimulationId);
  const setStoredSimulationId = useActiveSimulationStore((s) => s.setActiveSimulationId);

  const [riskType, setRiskType] = useState<RiskType>('flood');
  const [opacity, setOpacity] = useState<number>(0.72);
  const [thresholdResetCount, setThresholdResetCount] = useState<number>(0);
  const [thresholdsByType, setThresholdsByType] = useState<Record<RiskType, RiskThresholds>>({
    flood: RISK_TYPE_META.flood.defaultThresholds,
    erosion: RISK_TYPE_META.erosion.defaultThresholds,
  });

  const mapHandleRef = useRef<RiskMapHandle | null>(null);

  const {
    data: parcels = [],
    isLoading: loadingParcels,
    isError: errorParcels,
    refetch: refetchParcels,
  } = useParcelsQuery();

  const { data: history = [], isLoading: loadingHistory } = useSimulationsHistory();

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
      const match = parcelSimulations.find((s) => s.id === storedSimulationId);
      if (match) return match;
    }
    return parcelSimulations[0];
  }, [parcelSimulations, storedSimulationId]);

  useEffect(() => {
    if (activeSimulation && activeSimulation.id !== storedSimulationId) {
      setStoredSimulationId(activeSimulation.id);
    }
  }, [activeSimulation, storedSimulationId, setStoredSimulationId]);

  const {
    data: riskData = null,
    isLoading: loadingRisk,
    isFetching: fetchingRisk,
    isError: errorRisk,
    error: riskErrorObj,
    refetch: refetchRisk,
  } = useRiskMaps(activeParcel?.id ?? null, riskType, activeSimulation?.id ?? null);

  const currentThresholds = thresholdsByType[riskType];
  const typeMeta = RISK_TYPE_META[riskType];

  // Reclasificación en vivo al modificar los umbrales
  const reclassifiedZones = useMemo(() => {
    if (!riskData) return null;
    return reclassifyRiskZones(riskData.riskZones, currentThresholds);
  }, [riskData, currentThresholds]);

  const legendItems = useMemo(
    () => buildRiskLegend(currentThresholds, riskData?.unidad ?? typeMeta.unidad),
    [currentThresholds, riskData?.unidad, typeMeta.unidad],
  );

  const stats = useMemo(() => {
    if (!riskData || !reclassifiedZones) return [];
    return computeRiskStats(
      reclassifiedZones,
      currentThresholds,
      riskData.unidad,
      riskData.areaTotal_ha,
    );
  }, [riskData, reclassifiedZones, currentThresholds]);

  const altoStat = stats.find((s) => s.nivel === 'alto');
  const muyAltoStat = stats.find((s) => s.nivel === 'muy_alto');
  const combinedHighHa = Number(((altoStat?.areaHa ?? 0) + (muyAltoStat?.areaHa ?? 0)).toFixed(2));
  const combinedHighPct = Number(
    ((altoStat?.porcentaje ?? 0) + (muyAltoStat?.porcentaje ?? 0)).toFixed(1),
  );

  const handleUpdateThresholds = (next: RiskThresholds) => {
    setThresholdsByType((prev) => ({
      ...prev,
      [riskType]: next,
    }));
  };

  const handleResetThresholds = () => {
    setThresholdsByType((prev) => ({
      ...prev,
      [riskType]: RISK_TYPE_META[riskType].defaultThresholds,
    }));
    setThresholdResetCount((c) => c + 1);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        {/* Encabezado + botón Exportar mapa (todos los roles) */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-light pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-ink-primary">
                <ShieldAlert className="h-6 w-6 text-status-error" aria-hidden="true" />
                Susceptibilidad a Inundación y Erosión
              </h1>
              <EstimatedModelBadge />
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Zonificación de riesgo hidrológico, umbrales editables, puntos de desbordamiento y
              colindantes afectados · RF-08
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <MapExportMenu
              disabled={!riskData || !activeParcel}
              getExportOptions={() => {
                if (!riskData || !activeParcel) return null;
                return {
                  getCanvas: () => mapHandleRef.current?.getCanvas() ?? null,
                  filenameBase: `riesgo-${riskType}-${activeParcel.referenceCode}`,
                  title: `Mapa de Riesgo · ${typeMeta.tabLabel}`,
                  subtitle: `${activeParcel.municipality}, Chiapas (${formatNumber(activeParcel.areaHa, 2)} ha)`,
                  parcelName: activeParcel.name,
                  simulationSummary: activeSimulation
                    ? `Simulación activa: ${etiquetaMetodo(activeSimulation.parametros.metodo)} · P=${formatNumber(activeSimulation.parametros.precipitacion_mm, 1)} mm · Q=${formatNumber(activeSimulation.laminaEscurrida_mm, 2)} mm`
                    : undefined,
                  legendTitle: `Riesgo · ${typeMeta.tabLabel}`,
                  legendUnit: riskData.unidad,
                  legendItems,
                  statsRows: [
                    ...stats.map((s) => ({
                      label: s.label,
                      value: `${formatNumber(s.areaHa, 2)} ha (${formatNumber(s.porcentaje, 1)}%)`,
                    })),
                    {
                      label: 'Alto + Muy alto',
                      value: `${formatNumber(combinedHighHa, 2)} ha (${formatNumber(combinedHighPct, 1)}%)`,
                    },
                    {
                      label: 'Puntos desborde',
                      value: String(riskData.overflowPoints.length),
                    },
                  ],
                };
              }}
            />

            <Button variant="outline" size="sm" onClick={() => navigate('/simulacion')}>
              <Activity className="h-4 w-4" aria-hidden="true" />
              {canSimulate ? 'Nueva simulación' : 'Ver simulación'}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <DemoModeBanner message="Zonas de riesgo, puntos de desbordamiento y parcelas colindantes simulados localmente para validar GET /api/v1/simulations/{id}/risk." />
        <SimulationDisclaimerBanner />

        {/* Pestañas Inundación / Erosión hídrica + selector de simulación */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={riskType} onValueChange={(val) => setRiskType(val as RiskType)}>
            <TabsList>
              <TabsTrigger value="flood" className="gap-2">
                <Droplets className="h-4 w-4" aria-hidden="true" />
                Inundación
              </TabsTrigger>
              <TabsTrigger value="erosion" className="gap-2">
                <Mountain className="h-4 w-4" aria-hidden="true" />
                Erosión hídrica
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {!loadingHistory && activeSimulation && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="hydro">{etiquetaMetodo(activeSimulation.parametros.metodo)}</Badge>
              {parcelSimulations.length > 1 ? (
                <Select
                  aria-label="Seleccionar simulación de referencia"
                  value={activeSimulation.id}
                  onChange={(e) => setStoredSimulationId(e.target.value)}
                  className="min-h-[34px] w-auto py-1 text-xs"
                >
                  {parcelSimulations.map((sim) => (
                    <option key={sim.id} value={sim.id}>
                      P={formatNumber(sim.parametros.precipitacion_mm, 0)} mm · Q=
                      {formatNumber(sim.laminaEscurrida_mm, 1)} mm ({formatDateTime(sim.fecha)})
                    </option>
                  ))}
                </Select>
              ) : (
                <span className="text-ink-secondary">
                  P={formatNumber(activeSimulation.parametros.precipitacion_mm, 1)} mm · Q=
                  {formatNumber(activeSimulation.laminaEscurrida_mm, 2)} mm
                </span>
              )}
            </div>
          )}
        </div>

        {/* Alerta automática si existe superficie en nivel Alto o Muy alto */}
        {riskData && (
          <HighRiskAlertBanner
            tipo={riskType}
            highAreaHa={combinedHighHa}
            highPercent={combinedHighPct}
            veryHighAreaHa={muyAltoStat?.areaHa ?? 0}
          />
        )}

        {/* Estados principales de carga / error / vacío / contenido */}
        {loadingParcels || (loadingRisk && !riskData) ? (
          <div className="space-y-4">
            <LoadingSkeleton rows={6} />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <LoadingSkeleton rows={5} />
              <LoadingSkeleton rows={5} />
            </div>
          </div>
        ) : errorParcels ? (
          <ErrorState
            title="No se pudo cargar la parcela activa"
            description="Ocurrió un problema al consultar las parcelas del catastro."
            onRetry={() => void refetchParcels()}
          />
        ) : !activeParcel ? (
          <EmptyState
            title="Sin parcela activa seleccionada"
            description="Selecciona una parcela en el encabezado superior para analizar zonas susceptibles a inundación y erosión."
          />
        ) : errorRisk ? (
          <ErrorState
            title="No se pudieron cargar los mapas de riesgo"
            description={
              riskErrorObj instanceof Error
                ? riskErrorObj.message
                : 'No se pudo generar la zonificación de riesgo para esta simulación.'
            }
            onRetry={() => void refetchRisk()}
          />
        ) : riskData && reclassifiedZones ? (
          <>
            {/* Mapa MapLibre (izq) + Leyenda dinámica y Umbrales editables (der) */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <RiskZonesMap
                  ref={mapHandleRef}
                  riskData={riskData}
                  reclassifiedZones={reclassifiedZones}
                  isFetching={fetchingRisk}
                  mapBaseLayer={mapBaseLayer}
                  onBaseLayerChange={setMapBaseLayer}
                  opacity={opacity}
                  onOpacityChange={setOpacity}
                />
              </div>

              <div className="space-y-4 lg:col-span-4">
                <ScientificLegend
                  title={`Nivel de riesgo · ${typeMeta.tabLabel}`}
                  unit={riskData.unidad}
                  items={legendItems}
                />

                <RiskThresholdsPanel
                  resetKey={`${riskType}-${thresholdResetCount}`}
                  thresholds={currentThresholds}
                  defaultThresholds={typeMeta.defaultThresholds}
                  unidad={riskData.unidad}
                  onChangeThresholds={handleUpdateThresholds}
                  onReset={handleResetThresholds}
                />
              </div>
            </div>

            {/* Tabla + Gráfica Recharts + Puntos de desbordamiento + Parcelas colindantes */}
            <RiskStatsAndLists
              tipo={riskType}
              unidad={riskData.unidad}
              totalAreaHa={riskData.areaTotal_ha}
              stats={stats}
              overflowPoints={riskData.overflowPoints}
              neighborParcels={riskData.neighborParcels}
              onLocatePoint={(coords) => {
                mapHandleRef.current?.focusPoint(coords, 16.2);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}

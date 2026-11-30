import { useEffect, useMemo, useState } from 'react';
import {
  DemoModeBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/shared/components/StateFeedback';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { useUiStore } from '@/shared/stores/useUiStore';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import type { HydrologyOverlayContract } from '@/features/terrain3d/types/terrain.types';
import {
  useParcelDemQuery,
  useTopographicAnalysisQuery,
} from '@/features/terrain3d/hooks/useTerrainData';
import { useTerrainViewportStore } from '@/features/terrain3d/hooks/useTerrainViewportStore';
import { TerrainHeaderBar } from '@/features/terrain3d/components/TerrainHeaderBar';
import { TerrainViewport3D } from '@/features/terrain3d/components/TerrainViewport3D';
import { TerrainMap2D } from '@/features/terrain3d/components/TerrainMap2D';
import { CameraControlsBar } from '@/features/terrain3d/components/CameraControlsBar';
import { PointInspectorCard } from '@/features/terrain3d/components/PointInspectorCard';
import { TerrainLegendOverlay } from '@/features/terrain3d/components/TerrainLegendOverlay';
import { TerrainSidePanel } from '@/features/terrain3d/components/TerrainSidePanel';
import { DemImportModal } from '@/features/terrain3d/components/DemImportModal';
import { cn } from '@/shared/utils/cn';

export interface Terrain3DPageProps {
  /**
   * Puerto público opcional (RF-02.10) para que features/hydrology/ inyecte
   * capas de simulación/escurrimiento sobre el modelo 3D y 2D sin acoplamiento.
   */
  hydrologyContract?: HydrologyOverlayContract;
}

export function Terrain3DPage({ hydrologyContract }: Terrain3DPageProps) {
  const user = useAuthStore((s) => s.user);
  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const addToast = useUiStore((s) => s.addToast);

  const { data: parcels = [], isLoading: parcelsLoading } = useParcelsQuery();

  const activeParcel = useMemo(() => {
    if (parcels.length === 0) return null;
    return parcels.find((p) => p.id === activeParcelId) ?? parcels[0];
  }, [parcels, activeParcelId]);

  const effectiveParcelId = activeParcel?.id ?? null;

  const {
    data: dem,
    isLoading: demLoading,
    error: demError,
    refetch: refetchDem,
  } = useParcelDemQuery(effectiveParcelId);

  const {
    data: analysis,
    isLoading: analysisLoading,
    error: analysisError,
    refetch: refetchAnalysis,
  } = useTopographicAnalysisQuery(effectiveParcelId);

  const viewMode = useTerrainViewportStore((s) => s.viewMode);
  const verticalExaggeration = useTerrainViewportStore((s) => s.verticalExaggeration);
  const cameraPreset = useTerrainViewportStore((s) => s.cameraPreset);
  const cameraSignal = useTerrainViewportStore((s) => s.cameraSignal);
  const layers = useTerrainViewportStore((s) => s.layers);
  const inspectedPoint = useTerrainViewportStore((s) => s.inspectedPoint);
  const selectedRouteId = useTerrainViewportStore((s) => s.selectedRouteId);
  const lastValidatedDemFile = useTerrainViewportStore((s) => s.lastValidatedDemFile);
  const mobilePanelOpen = useTerrainViewportStore((s) => s.mobilePanelOpen);

  const setViewMode = useTerrainViewportStore((s) => s.setViewMode);
  const setVerticalExaggeration = useTerrainViewportStore((s) => s.setVerticalExaggeration);
  const triggerCameraPreset = useTerrainViewportStore((s) => s.triggerCameraPreset);
  const triggerCameraAction = useTerrainViewportStore((s) => s.triggerCameraAction);
  const focusCameraOnLonLat = useTerrainViewportStore((s) => s.focusCameraOnLonLat);
  const setSurfaceMode = useTerrainViewportStore((s) => s.setSurfaceMode);
  const setSurfaceOpacity = useTerrainViewportStore((s) => s.setSurfaceOpacity);
  const toggleLayer = useTerrainViewportStore((s) => s.toggleLayer);
  const setLayerOpacity = useTerrainViewportStore((s) => s.setLayerOpacity);
  const setInspectedPoint = useTerrainViewportStore((s) => s.setInspectedPoint);
  const setSelectedRouteId = useTerrainViewportStore((s) => s.setSelectedRouteId);
  const setLastValidatedDemFile = useTerrainViewportStore((s) => s.setLastValidatedDemFile);
  const setMobilePanelOpen = useTerrainViewportStore((s) => s.setMobilePanelOpen);
  const resetOnParcelChange = useTerrainViewportStore((s) => s.resetOnParcelChange);

  const [demModalOpen, setDemModalOpen] = useState(false);

  // Al cambiar de parcela, sincronizar cámara y limpiar inspección anterior
  useEffect(() => {
    if (effectiveParcelId) {
      resetOnParcelChange();
    }
  }, [effectiveParcelId, resetOnParcelChange]);

  // Seleccionar ruta principal por defecto al cargar análisis
  useEffect(() => {
    if (analysis && analysis.runoffRoutes.length > 0 && !selectedRouteId) {
      setSelectedRouteId(analysis.runoffRoutes[0].id);
    }
  }, [analysis, selectedRouteId, setSelectedRouteId]);

  const canUploadDem = user?.role === 'admin' || user?.role === 'hydrological_analyst';

  if (parcelsLoading) {
    return (
      <div className="p-5">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (!activeParcel) {
    return (
      <div className="p-5">
        <EmptyState
          title="Sin parcelas disponibles para visualizar"
          description="Tu usuario no tiene parcelas asignadas o registradas para análisis topográfico 3D."
        />
      </div>
    );
  }

  const queryError = demError || analysisError;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-bg">
      {/* Cabecera de módulo con selector 3D/2D y RBAC */}
      <TerrainHeaderBar
        parcels={parcels}
        activeParcel={activeParcel}
        viewMode={viewMode}
        canUploadDem={canUploadDem}
        onSelectParcel={(id) => setActiveParcelId(id)}
        onChangeViewMode={setViewMode}
        onOpenDemModal={() => setDemModalOpen(true)}
        onToggleMobilePanel={() => setMobilePanelOpen(!mobilePanelOpen)}
      />

      {/* Aviso obligatorio de datos demostrativos */}
      <div className="shrink-0 border-b border-border-light bg-surface-bg px-3 py-1.5 sm:px-4">
        <div className="hidden sm:block">
          <DemoModeBanner message="Los modelos DEM, curvas de nivel, pendientes, vectores de flujo y zonas de convergencia son sintéticos determinísticos para demostración visual; no constituyen mediciones reales ni resultados de backend." />
        </div>
        <div className="sm:hidden">
          <DemoModeBanner message="DEM y análisis topográfico sintéticos para demostración visual (sin backend)." />
        </div>
      </div>

      {/* Área geoespacial principal */}
      {demLoading || analysisLoading ? (
        <div className="p-5">
          <LoadingSkeleton rows={6} />
        </div>
      ) : queryError || !dem || !analysis ? (
        <div className="p-5">
          <ErrorState
            title="Error al cargar el modelo topográfico"
            description={
              queryError instanceof Error
                ? queryError.message
                : 'No fue posible preparar el modelo DEM para la parcela seleccionada.'
            }
            onRetry={() => {
              void refetchDem();
              void refetchAnalysis();
            }}
          />
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Lienzo protagonista 3D o 2D sincronizado */}
          <div className="relative min-h-[340px] min-w-0 flex-1 overflow-hidden">
            {viewMode === '3d' ? (
              <TerrainViewport3D
                parcel={activeParcel}
                dem={dem}
                analysis={analysis}
                layers={layers}
                verticalExaggeration={verticalExaggeration}
                cameraSignal={cameraSignal}
                selectedRouteId={selectedRouteId}
                inspectedPoint={inspectedPoint}
                externalOverlays={hydrologyContract?.layers}
                onInspectPoint={setInspectedPoint}
                onSelectRoute={setSelectedRouteId}
                onFallbackTo2D={() => {
                  setViewMode('2d');
                  addToast('Cambiado a Mapa 2D sincronizado.', 'info');
                }}
                onTriggerCameraAction={triggerCameraAction}
              />
            ) : (
              <TerrainMap2D
                parcel={activeParcel}
                dem={dem}
                analysis={analysis}
                layers={layers}
                cameraSignal={cameraSignal}
                selectedRouteId={selectedRouteId}
                inspectedPoint={inspectedPoint}
                externalOverlays={hydrologyContract?.layers}
                onInspectPoint={setInspectedPoint}
                onSelectRoute={setSelectedRouteId}
              />
            )}

            {/* Barra de controles de cámara 3D (superior izquierda, con margen seguro respecto al indicador Norte) */}
            {viewMode === '3d' && (
              <div className="pointer-events-none absolute left-3 right-28 top-3 z-10">
                <CameraControlsBar
                  activePreset={cameraPreset}
                  verticalExaggeration={verticalExaggeration}
                  onSelectPreset={triggerCameraPreset}
                  onCameraAction={triggerCameraAction}
                  onChangeVerticalExaggeration={setVerticalExaggeration}
                />
              </div>
            )}

            {/* Ficha de inspección puntual (esquina inferior derecha) */}
            {inspectedPoint && (
              <div className="pointer-events-none absolute bottom-3 right-3 z-20">
                <PointInspectorCard
                  point={inspectedPoint}
                  onClose={() => setInspectedPoint(null)}
                />
              </div>
            )}

            {/* Leyenda científica multimodal (esquina inferior izquierda) */}
            <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden sm:block">
              <TerrainLegendOverlay
                dem={dem}
                layers={layers}
                externalOverlays={hydrologyContract?.layers}
              />
            </div>

            {/* Pista discreta de interacción */}
            {!inspectedPoint && (
              <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden rounded border border-border-subtle bg-surface-card/90 px-2.5 py-1 text-[11px] font-semibold text-ink-secondary shadow-sm md:block">
                Haz clic sobre el terreno para inspeccionar elevación y pendiente
              </div>
            )}
          </div>

          {/* Backdrop en tablet/móvil cuando se abre el panel lateral */}
          {mobilePanelOpen && (
            <div
              className="fixed inset-0 top-[60px] z-20 bg-slate-900/40 xl:hidden"
              onClick={() => setMobilePanelOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* Panel lateral derecho (fijo en >=1280px, drawer deslizable en <=1279px) */}
          <div
            data-testid="terrain-side-panel-wrapper"
            className={cn(
              'z-30 h-full w-[340px] max-w-[92vw] shrink-0 border-l border-border-subtle bg-surface-card shadow-lg transition-transform duration-200 xl:static xl:translate-x-0 xl:shadow-none',
              'fixed bottom-0 right-0 top-[60px] xl:top-auto',
              mobilePanelOpen ? 'translate-x-0' : 'translate-x-full xl:translate-x-0',
            )}
          >
            <TerrainSidePanel
              parcel={activeParcel}
              dem={dem}
              analysis={analysis}
              layers={layers}
              selectedRouteId={selectedRouteId}
              canUploadDem={canUploadDem}
              lastValidatedDemFile={lastValidatedDemFile}
              hydrologyContract={hydrologyContract}
              onChangeSurfaceMode={setSurfaceMode}
              onChangeSurfaceOpacity={setSurfaceOpacity}
              onToggleLayer={toggleLayer}
              onChangeLayerOpacity={setLayerOpacity}
              onSelectRoute={(id) => {
                setSelectedRouteId(id);
                const found = analysis.runoffRoutes.find((r) => r.id === id);
                if (found && found.geometry.coordinates.length > 0) {
                  const mid = found.geometry.coordinates[Math.floor(found.geometry.coordinates.length / 2)];
                  focusCameraOnLonLat(mid[0], mid[1]);
                }
              }}
              onFocusLonLat={(lon, lat) => {
                focusCameraOnLonLat(lon, lat);
                setMobilePanelOpen(false);
              }}
              onOpenDemModal={() => setDemModalOpen(true)}
              onCloseMobile={() => setMobilePanelOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Modal de validación local de archivo DEM (RBAC) */}
      {canUploadDem && (
        <DemImportModal
          open={demModalOpen}
          onOpenChange={setDemModalOpen}
          parcel={activeParcel}
          onValidated={(res) => {
            setLastValidatedDemFile(res);
            addToast(
              `Archivo "${res.fileName}" validado en formato local (sin procesamiento backend).`,
              'info',
            );
          }}
        />
      )}
    </div>
  );
}

export default Terrain3DPage;

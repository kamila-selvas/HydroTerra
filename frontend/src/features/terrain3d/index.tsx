import { lazy, Suspense } from 'react';
import { LoadingSkeleton } from '@/shared/components/StateFeedback';
import type { Terrain3DPageProps } from '@/features/terrain3d/pages/Terrain3DPage';

/**
 * Carga diferida (code-splitting) del módulo 3D para aislar Three.js,
 * @react-three/fiber y @react-three/drei fuera del bundle inicial.
 */
const LazyTerrain3DPage = lazy(() => import('@/features/terrain3d/pages/Terrain3DPage'));

export function Terrain3DPage(props: Terrain3DPageProps) {
  return (
    <Suspense
      fallback={
        <div className="p-5">
          <LoadingSkeleton rows={6} />
        </div>
      }
    >
      <LazyTerrain3DPage {...props} />
    </Suspense>
  );
}

// Re-exportación de contratos públicos para integración con features/hydrology/ y backend
export type {
  CameraPreset,
  ConvergenceZone,
  DemFileValidationResult,
  DemMeshDataset,
  DemMetadata,
  DepressionZone,
  ElevationStats,
  FlowVectorSample,
  HydrologyOverlayContract,
  HydrologyOverlayLayer,
  HydrologyOverlayLegendItem,
  InspectedTerrainPoint,
  ReliefZoneMarker,
  RunoffRoute,
  ScientificUnits,
  SlopeClassSummary,
  TerrainLayerVisibilityState,
  TerrainServiceAdapter,
  TerrainSurfaceMode,
  TerrainViewMode,
  TopographicAnalysisDataset,
} from '@/features/terrain3d/types/terrain.types';
export type { Terrain3DPageProps } from '@/features/terrain3d/pages/Terrain3DPage';

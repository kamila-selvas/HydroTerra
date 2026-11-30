import { Component, useEffect, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { AlertTriangle, Map } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import type { Parcel } from '@/shared/types/domain.types';
import type {
  CameraPreset,
  DemMeshDataset,
  HydrologyOverlayLayer,
  InspectedTerrainPoint,
  TerrainLayerVisibilityState,
  TopographicAnalysisDataset,
} from '@/features/terrain3d/types/terrain.types';
import type { CameraActionSignal } from '@/features/terrain3d/hooks/useTerrainViewportStore';
import { TerrainMesh3D } from '@/features/terrain3d/components/TerrainMesh3D';
import { TerrainFlowOverlays3D } from '@/features/terrain3d/components/TerrainFlowOverlays3D';
import { lonLatToWorld } from '@/features/terrain3d/utils/demGeometry';
import { detectWebGlSupport } from '@/features/terrain3d/utils/webglSupport';

export interface Terrain3DTelemetrySnapshot {
  renderer: string;
  vendor: string;
  geometries: number;
  textures: number;
  drawCalls: number;
  triangles: number;
  programs: number;
}

declare global {
  interface Window {
    __HYDROTERRA_GET_3D_TELEMETRY__?: () => Terrain3DTelemetrySnapshot | null;
  }
}

interface TerrainViewport3DProps {
  parcel: Parcel;
  dem: DemMeshDataset;
  analysis: TopographicAnalysisDataset;
  layers: TerrainLayerVisibilityState;
  verticalExaggeration: number;
  cameraSignal: CameraActionSignal | null;
  selectedRouteId: string | null;
  inspectedPoint: InspectedTerrainPoint | null;
  externalOverlays?: HydrologyOverlayLayer[];
  onInspectPoint: (point: InspectedTerrainPoint) => void;
  onSelectRoute: (routeId: string) => void;
  onFallbackTo2D: () => void;
  onTriggerCameraAction: (
    type: Exclude<CameraActionSignal['type'], 'preset' | 'focus-lonlat'>,
  ) => void;
}

function getPresetCameraCoords(preset: CameraPreset): {
  position: [number, number, number];
  target: [number, number, number];
} {
  switch (preset) {
    case 'top':
      return { position: [0, 18.5, 0.01], target: [0, 0.5, 0] };
    case 'south-profile':
      return { position: [0, 3.6, 16.5], target: [0, 1.0, 0] };
    case 'west-profile':
      return { position: [-16.5, 3.6, 0], target: [0, 1.0, 0] };
    case 'isometric':
    default:
      return { position: [11.2, 9.8, 12.2], target: [0, 0.6, 0] };
  }
}

function RendererLifecycleBridge({
  onContextLost,
  onContextRestored,
}: {
  onContextLost: () => void;
  onContextRestored: () => void;
}) {
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    const rawContext = gl.getContext();
    const debugInfo = rawContext.getExtension('WEBGL_debug_renderer_info');
    const rendererName = debugInfo
      ? String(rawContext.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
      : String(rawContext.getParameter(rawContext.RENDERER));
    const vendorName = debugInfo
      ? String(rawContext.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL))
      : String(rawContext.getParameter(rawContext.VENDOR));

    const handleLost = (event: Event) => {
      event.preventDefault();
      onContextLost();
    };
    const handleRestored = () => {
      onContextRestored();
    };

    canvas.addEventListener('webglcontextlost', handleLost, false);
    canvas.addEventListener('webglcontextrestored', handleRestored, false);

    window.__HYDROTERRA_GET_3D_TELEMETRY__ = () => ({
      renderer: rendererName,
      vendor: vendorName,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      programs: gl.info.programs?.length ?? 0,
    });

    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost, false);
      canvas.removeEventListener('webglcontextrestored', handleRestored, false);
      window.__HYDROTERRA_GET_3D_TELEMETRY__ = undefined;
    };
  }, [gl, onContextLost, onContextRestored]);

  return null;
}

function CameraRig({
  dem,
  verticalExaggeration,
  cameraSignal,
}: {
  dem: DemMeshDataset;
  verticalExaggeration: number;
  cameraSignal: CameraActionSignal | null;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!cameraSignal || !controls) return;

    if (cameraSignal.type === 'preset' || cameraSignal.type === 'reset') {
      const preset =
        cameraSignal.type === 'reset' ? 'isometric' : (cameraSignal.preset ?? 'isometric');
      const { position, target } = getPresetCameraCoords(preset);
      camera.position.set(...position);
      controls.target.set(...target);
      controls.update();
      return;
    }

    if (cameraSignal.type === 'zoom-in' || cameraSignal.type === 'zoom-out') {
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      const scale = cameraSignal.type === 'zoom-in' ? 0.82 : 1.22;
      const newLen = Math.max(5.5, Math.min(30, offset.length() * scale));
      offset.setLength(newLen);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      return;
    }

    if (cameraSignal.type === 'rotate-left' || cameraSignal.type === 'rotate-right') {
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      const angle = cameraSignal.type === 'rotate-left' ? 0.32 : -0.32;
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      return;
    }

    if (cameraSignal.type === 'focus-lonlat' && cameraSignal.lonLat) {
      const [lon, lat] = cameraSignal.lonLat;
      const [wx, wy, wz] = lonLatToWorld(lon, lat, dem, verticalExaggeration, 0.2);
      controls.target.set(wx, wy, wz);
      camera.position.set(wx + 5.8, wy + 5.6, wz + 6.4);
      controls.update();
    }
  }, [cameraSignal, camera, dem, verticalExaggeration]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={4.8}
      maxDistance={32}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={[0, 0.6, 0]}
    />
  );
}

interface BoundaryProps {
  children: ReactNode;
  onError: (message: string) => void;
}

interface BoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _info: ErrorInfo): void {
    this.props.onError(error.message || 'Error al inicializar el visor WebGL 3D.');
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export function TerrainViewport3D({
  parcel,
  dem,
  analysis,
  layers,
  verticalExaggeration,
  cameraSignal,
  selectedRouteId,
  inspectedPoint,
  externalOverlays,
  onInspectPoint,
  onSelectRoute,
  onFallbackTo2D,
  onTriggerCameraAction,
}: TerrainViewport3DProps) {
  const [webglState, setWebglState] = useState(() => detectWebGlSupport());
  const [contextLost, setContextLost] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  const unavailableReason = !webglState.supported
    ? webglState.reason
    : contextLost
      ? 'Se perdió el contexto gráfico WebGL. Puedes reintentar o continuar en la vista de Mapa 2D sincronizada.'
      : runtimeError;

  function handleRetryWebGl() {
    setContextLost(false);
    setRuntimeError(null);
    setWebglReady(false);
    setWebglState(detectWebGlSupport());
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      onTriggerCameraAction('reset');
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      onTriggerCameraAction('zoom-in');
    } else if (e.key === '-') {
      e.preventDefault();
      onTriggerCameraAction('zoom-out');
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onTriggerCameraAction('rotate-left');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onTriggerCameraAction('rotate-right');
    }
  }

  if (unavailableReason) {
    return (
      <div
        data-testid="terrain-webgl-fallback"
        role="alert"
        className="relative z-30 flex h-full w-full flex-col items-center justify-center bg-surface-bg px-6 py-10 text-center"
      >
        <div className="max-w-lg rounded-md border border-[#D97706] bg-surface-card p-6 shadow-sm">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-status-warning-bg text-status-warning">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-ink-primary">
            Visor tridimensional WebGL no disponible
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{unavailableReason}</p>
          <p className="mt-2 text-xs text-ink-secondary">
            Todas las capas topográficas (RF-05), estadísticas del relieve y selección de parcela
            siguen disponibles en el mapa 2D sincronizado.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Button variant="hydro" size="sm" onClick={onFallbackTo2D}>
              <Map className="h-4 w-4" aria-hidden="true" />
              Cambiar a Mapa 2D
            </Button>
            <Button variant="outline" size="sm" onClick={handleRetryWebGl}>
              Reintentar WebGL 3D
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="terrain-3d-canvas-container"
      data-webgl-ready={webglReady ? 'true' : 'false'}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label={`Visor tridimensional DEM de la parcela ${parcel.name}. Haz clic sobre el terreno para inspeccionar elevación y pendiente. Usa flechas para rotar, más o menos para zoom y R para restablecer cámara.`}
      className="relative h-full w-full select-none bg-[#EDF2F7] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hydro"
    >
      <CanvasErrorBoundary onError={(msg) => setRuntimeError(msg)}>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [11.2, 9.8, 12.2], fov: 40, near: 0.1, far: 160 }}
          gl={{
            antialias: true,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
          }}
          onCreated={() => {
            setWebglReady(true);
          }}
        >
          <color attach="background" args={['#EDF2F7']} />
          <ambientLight intensity={0.65} />
          <hemisphereLight args={['#F8FAFC', '#64748B', 0.58]} />
          <directionalLight position={[14, 22, 12]} intensity={1.15} />
          <directionalLight position={[-12, 10, -10]} intensity={0.35} />

          <RendererLifecycleBridge
            onContextLost={() => setContextLost(true)}
            onContextRestored={() => setContextLost(false)}
          />

          {/* Grilla de referencia espacial discreta */}
          <gridHelper args={[24, 24, '#94A3B8', '#CBD5E1']} position={[0, -0.41, 0]} />

          <TerrainMesh3D
            dem={dem}
            surfaceMode={layers.surfaceMode}
            surfaceOpacity={layers.surfaceOpacity}
            verticalExaggeration={verticalExaggeration}
            onInspectPoint={onInspectPoint}
          />

          <TerrainFlowOverlays3D
            parcel={parcel}
            dem={dem}
            analysis={analysis}
            layers={layers}
            verticalExaggeration={verticalExaggeration}
            selectedRouteId={selectedRouteId}
            inspectedPoint={inspectedPoint}
            externalOverlays={externalOverlays}
            onSelectRoute={onSelectRoute}
          />

          <CameraRig
            dem={dem}
            verticalExaggeration={verticalExaggeration}
            cameraSignal={cameraSignal}
          />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Indicador discreto de orientación Norte */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded border border-border-subtle bg-surface-card/95 px-2.5 py-1 text-[11px] font-bold text-ink-primary shadow-sm"
      >
        <span className="inline-block h-2 w-2 rounded-full bg-brand-forest" />
        <span>Norte ↑ (−Z)</span>
      </div>
    </div>
  );
}

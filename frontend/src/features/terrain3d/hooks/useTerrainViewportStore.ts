import { create } from 'zustand';
import type {
  CameraPreset,
  DemFileValidationResult,
  InspectedTerrainPoint,
  TerrainLayerVisibilityState,
  TerrainSurfaceMode,
  TerrainViewMode,
} from '@/features/terrain3d/types/terrain.types';

export type TerrainOverlayKey =
  | 'contours'
  | 'reliefZones'
  | 'depressions'
  | 'flowVectors'
  | 'runoffRoutes'
  | 'convergenceZones';

export interface CameraActionSignal {
  type: 'preset' | 'reset' | 'zoom-in' | 'zoom-out' | 'rotate-left' | 'rotate-right' | 'focus-lonlat';
  preset?: CameraPreset;
  lonLat?: [number, number];
  nonce: number;
}

interface TerrainViewportStoreState {
  viewMode: TerrainViewMode;
  verticalExaggeration: number;
  cameraPreset: CameraPreset;
  cameraSignal: CameraActionSignal | null;
  layers: TerrainLayerVisibilityState;
  inspectedPoint: InspectedTerrainPoint | null;
  selectedRouteId: string | null;
  lastValidatedDemFile: DemFileValidationResult | null;
  mobilePanelOpen: boolean;

  setViewMode: (mode: TerrainViewMode) => void;
  setVerticalExaggeration: (factor: number) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  triggerCameraAction: (
    type: Exclude<CameraActionSignal['type'], 'preset' | 'focus-lonlat'>,
  ) => void;
  focusCameraOnLonLat: (lon: number, lat: number) => void;
  setSurfaceMode: (mode: TerrainSurfaceMode) => void;
  setSurfaceOpacity: (opacity: number) => void;
  toggleLayer: (key: TerrainOverlayKey) => void;
  setLayerOpacity: (key: TerrainOverlayKey, opacity: number) => void;
  setInspectedPoint: (point: InspectedTerrainPoint | null) => void;
  setSelectedRouteId: (routeId: string | null) => void;
  setLastValidatedDemFile: (result: DemFileValidationResult | null) => void;
  setMobilePanelOpen: (open: boolean) => void;
  resetOnParcelChange: () => void;
}

export const INITIAL_TERRAIN_LAYERS: TerrainLayerVisibilityState = {
  surfaceMode: 'elevation',
  surfaceOpacity: 1,
  contours: { visible: true, opacity: 0.85 },
  reliefZones: { visible: false, opacity: 0.85 },
  depressions: { visible: true, opacity: 0.85 },
  flowVectors: { visible: false, opacity: 0.85 },
  runoffRoutes: { visible: true, opacity: 0.95 },
  convergenceZones: { visible: true, opacity: 0.85 },
};

export const useTerrainViewportStore = create<TerrainViewportStoreState>((set) => ({
  viewMode: '3d',
  verticalExaggeration: 2.0,
  cameraPreset: 'isometric',
  cameraSignal: null,
  layers: structuredClone(INITIAL_TERRAIN_LAYERS),
  inspectedPoint: null,
  selectedRouteId: null,
  lastValidatedDemFile: null,
  mobilePanelOpen: false,

  setViewMode: (viewMode) => set({ viewMode }),
  setVerticalExaggeration: (factor) =>
    set({ verticalExaggeration: Math.max(1, Math.min(5, Number(factor.toFixed(2)))) }),

  triggerCameraPreset: (preset) =>
    set({
      cameraPreset: preset,
      cameraSignal: { type: 'preset', preset, nonce: Date.now() + Math.random() },
    }),

  triggerCameraAction: (type) =>
    set((s) => ({
      cameraPreset: type === 'reset' ? 'isometric' : s.cameraPreset,
      cameraSignal: { type, nonce: Date.now() + Math.random() },
    })),

  focusCameraOnLonLat: (lon, lat) =>
    set({
      cameraSignal: {
        type: 'focus-lonlat',
        lonLat: [lon, lat],
        nonce: Date.now() + Math.random(),
      },
    }),

  setSurfaceMode: (surfaceMode) =>
    set((s) => ({ layers: { ...s.layers, surfaceMode } })),

  setSurfaceOpacity: (surfaceOpacity) =>
    set((s) => ({
      layers: { ...s.layers, surfaceOpacity: Math.max(0.25, Math.min(1, surfaceOpacity)) },
    })),

  toggleLayer: (key) =>
    set((s) => ({
      layers: {
        ...s.layers,
        [key]: { ...s.layers[key], visible: !s.layers[key].visible },
      },
    })),

  setLayerOpacity: (key, opacity) =>
    set((s) => ({
      layers: {
        ...s.layers,
        [key]: { ...s.layers[key], opacity: Math.max(0.1, Math.min(1, opacity)) },
      },
    })),

  setInspectedPoint: (inspectedPoint) => set({ inspectedPoint }),
  setSelectedRouteId: (selectedRouteId) => set({ selectedRouteId }),
  setLastValidatedDemFile: (lastValidatedDemFile) => set({ lastValidatedDemFile }),
  setMobilePanelOpen: (mobilePanelOpen) => set({ mobilePanelOpen }),

  resetOnParcelChange: () =>
    set({
      inspectedPoint: null,
      selectedRouteId: null,
      cameraPreset: 'isometric',
      cameraSignal: { type: 'reset', nonce: Date.now() + Math.random() },
    }),
}));

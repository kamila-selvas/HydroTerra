import type { FeatureCollection, LineString, Point, Polygon } from 'geojson';
import type { DataProvenance } from '@/shared/types/domain.types';

export type TerrainSurfaceMode = 'elevation' | 'slope' | 'aspect' | 'accumulation';
export type TerrainViewMode = '3d' | '2d';
export type CameraPreset = 'isometric' | 'top' | 'south-profile' | 'west-profile';

export interface ScientificUnits {
  elevation: 'm s.n.m.';
  slopePercent: '%';
  slopeDegrees: '°';
  distance: 'm';
  area: 'm²';
  resolution: 'm/px';
}

export const DEFAULT_SCIENTIFIC_UNITS: ScientificUnits = {
  elevation: 'm s.n.m.',
  slopePercent: '%',
  slopeDegrees: '°',
  distance: 'm',
  area: 'm²',
  resolution: 'm/px',
};

/**
 * Metadatos geoespaciales de un Modelo Digital de Elevación (DEM).
 * Contrato preparado para integración con el backend geoespacial (PostGIS / GDAL / Rasterio).
 */
export interface DemMetadata {
  id: string;
  parcelId: string;
  sourceName: string;
  /** Sistema de referencia de coordenadas (ej. EPSG:4326 o EPSG:32615) */
  crs: string;
  /** Resolución espacial de celda en metros por píxel */
  resolutionMeters: number;
  /** Dimensiones de la grilla DEM */
  rows: number;
  cols: number;
  /** Valor sentinela para celdas sin datos (NoData) */
  noDataValue: number | null;
  /** Límites geográficos [minLon, minLat, maxLon, maxLat] en EPSG:4326 */
  bounds: [number, number, number, number];
  /** Unidades científicas explícitas */
  units: ScientificUnits;
  capturedAt: string;
  provenance: DataProvenance;
  provenanceNote: string;
  isDemoData: boolean;
}

export interface ElevationStats {
  minElevationM: number;
  maxElevationM: number;
  meanElevationM: number;
  reliefDeltaM: number;
  meanSlopePct: number;
  maxSlopePct: number;
  validCellCount: number;
  noDataCellCount: number;
}

export interface DemMeshDataset {
  metadata: DemMetadata;
  stats: ElevationStats;
  /** Grilla plana row-major (rows * cols, norte a sur, oeste a este) en m s.n.m. o noDataValue */
  elevationsM: number[];
  /** Pendiente por celda en porcentaje (rows * cols) */
  slopesPct: number[];
  /** Pendiente por celda en grados (rows * cols) */
  slopesDeg: number[];
  /** Orientación de ladera (aspecto) en grados [0..360), 0 = Norte */
  aspectsDeg: number[];
  /** Acumulación de flujo superficial normalizada [0..1] para visualización */
  flowAccumulationNorm: number[];
  /** Máscara booleana indicando si la celda cae dentro del polígono de la parcela */
  insideParcelMask: boolean[];
}

export interface SlopeClassSummary {
  id: 'flat' | 'gentle' | 'moderate' | 'steep' | 'very-steep';
  label: string;
  rangePct: string;
  rangeDeg: string;
  color: string;
  areaSharePct: number;
}

export interface ReliefZoneMarker {
  id: string;
  kind: 'high' | 'low';
  label: string;
  center: [number, number];
  elevationM: number;
  estimatedAreaM2: number;
  polygon: Polygon;
}

export interface DepressionZone {
  id: string;
  label: string;
  center: [number, number];
  minElevationM: number;
  depthMeters: number;
  estimatedAreaM2: number;
  polygon: Polygon;
}

export interface FlowVectorSample {
  id: string;
  position: [number, number];
  elevationM: number;
  /** Azimut D8 en grados [0..360), 0 = Norte, 90 = Este */
  directionDeg: number;
  cardinalLabel: string;
  /** Magnitud relativa [0..1] */
  magnitude: number;
}

export interface RunoffRoute {
  id: string;
  name: string;
  order: 'primary' | 'secondary';
  lengthMeters: number;
  meanSlopePct: number;
  startElevationM: number;
  endElevationM: number;
  geometry: LineString;
  elevationProfile: Array<{ distanceM: number; elevationM: number }>;
}

export interface ConvergenceZone {
  id: string;
  label: string;
  center: [number, number];
  elevationM: number;
  contributingRoutes: number;
  relativeIntensity: 'low' | 'medium' | 'high';
  estimatedAreaM2: number;
  polygon: Polygon;
}

export interface TopographicAnalysisDataset {
  parcelId: string;
  crs: string;
  bounds: [number, number, number, number];
  units: ScientificUnits;
  provenance: DataProvenance;
  provenanceNote: string;
  isDemoData: boolean;
  slopeDistribution: SlopeClassSummary[];
  highZones: ReliefZoneMarker[];
  lowZones: ReliefZoneMarker[];
  contourLines: FeatureCollection<LineString, { elevationM: number; isMajor: boolean }>;
  flowVectors: FlowVectorSample[];
  runoffRoutes: RunoffRoute[];
  convergenceZones: ConvergenceZone[];
  depressions: DepressionZone[];
}

export interface InspectedTerrainPoint {
  lon: number;
  lat: number;
  row: number;
  col: number;
  elevationM: number;
  slopePct: number;
  slopeDeg: number;
  aspectDeg: number;
  aspectCardinal: string;
  flowAccumulationNorm: number;
  accumulationClass: 'Baja' | 'Media' | 'Alta';
  insideParcel: boolean;
  sourceView: TerrainViewMode;
}

export interface TerrainLayerControl {
  visible: boolean;
  opacity: number; // 0..1
}

export interface TerrainLayerVisibilityState {
  surfaceMode: TerrainSurfaceMode;
  surfaceOpacity: number; // 0.2..1
  contours: TerrainLayerControl;
  reliefZones: TerrainLayerControl;
  depressions: TerrainLayerControl;
  flowVectors: TerrainLayerControl;
  runoffRoutes: TerrainLayerControl;
  convergenceZones: TerrainLayerControl;
}

/**
 * Resultado estricto de validación local en cliente para archivos DEM.
 * Nunca inventa CRS, resolución ni dimensiones si no provienen de procesamiento real en backend.
 */
export interface DemFileValidationResult {
  valid: boolean;
  fileName: string;
  fileSizeBytes: number;
  extension: string;
  detectedFormatLabel: string;
  processedByBackend: false;
  warnings: string[];
  errors: string[];
  validatedAt: string;
}

/**
 * Contrato público extensible (RF-02.10) para que features/hydrology/ (RF-06/07/08)
 * inyecte capas hidrológicas sobre el terreno 3D y 2D sin acoplar implementaciones.
 */
export interface HydrologyOverlayLegendItem {
  label: string;
  range: string;
  color: string;
  pattern?: 'solid' | 'diagonal' | 'cross';
}

export interface HydrologyOverlayLayer {
  id: string;
  label: string;
  description?: string;
  parcelId: string;
  visible: boolean;
  opacity: number; // 0..1
  provenance: DataProvenance;
  isDemoData: boolean;
  geojson: FeatureCollection<Polygon | LineString | Point>;
  color: string;
  zOffsetMeters?: number;
  legendTitle?: string;
  legendUnit?: string;
  legendItems?: HydrologyOverlayLegendItem[];
}

export interface HydrologyOverlayContract {
  /** Capas externas inyectadas desde features/hydrology/ */
  layers: HydrologyOverlayLayer[];
  /** Callback opcional cuando el usuario alterna visibilidad u opacidad desde el panel 3D */
  onToggleLayer?: (layerId: string, visible: boolean) => void;
  onChangeOpacity?: (layerId: string, opacity: number) => void;
}

/**
 * Contrato de servicio desacoplado para alternar entre modo demostración local
 * y futura integración REST/PostGIS implementada por el equipo de backend.
 */
export interface TerrainServiceAdapter {
  getParcelDem(parcelId: string): Promise<DemMeshDataset>;
  getTopographicAnalysis(parcelId: string): Promise<TopographicAnalysisDataset>;
  validateDemFileLocally(file: File): Promise<DemFileValidationResult>;
}

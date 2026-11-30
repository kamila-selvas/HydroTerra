// ─── Tipos del módulo de Simulación y Mapas Hidrológicos ──────────────────────
import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import type { LegendItem } from '@/shared/components/ScientificLegend';

export type MetodoSimulacion = 'SCS-CN' | 'Racional';

export interface SimulationParams {
  metodo: MetodoSimulacion;
  precipitacion_mm: number;
  intensidad_mmh: number;
  duracion_h: number;
  cn: number;
  coeficienteC: number;
  area_ha: number;
}

export interface SimulationRequestPayload extends SimulationParams {
  parcelaId: string;
  parcelaNombre: string;
  usuario: string;
}

export interface SimulationTimePoint {
  tiempo_h: number;
  etiqueta: string;
  precipitacion_mm: number;
  infiltracion_mm: number;
  escurrimiento_mm: number;
  caudal_m3s: number;
}

export interface SimulationCalculationOutput {
  S_mm: number;
  Ia_mm: number;
  laminaEscurrida_mm: number;
  volumenEscurrido_m3: number;
  infiltrado_mm: number;
  volumenInfiltrado_m3: number;
  caudalPico_m3s: number;
  porcentajeEscurrimiento: number;
  porcentajeInfiltracion: number;
  serieTemporal: SimulationTimePoint[];
}

export interface SimulationRecord extends SimulationCalculationOutput {
  id: string;
  fecha: string;
  parcelaId: string;
  parcelaNombre: string;
  parcelaMunicipio?: string;
  usuario: string;
  parametros: SimulationParams;
  fuente: 'estimated';
}

// ─── Tipos para Mapas Temáticos Hidrológicos (/mapas-hidrologicos) ────────────

export type ThematicVariable =
  | 'flow_direction'
  | 'flow_accumulation'
  | 'slope'
  | 'runoff_concentration'
  | 'runoff_level';

export interface ThematicVariableMeta {
  key: ThematicVariable;
  label: string;
  shortLabel: string;
  unit: string;
  description: string;
  colors: readonly string[];
  legend: LegendItem[];
}

export interface FlowPathProperties {
  id: string;
  nombre: string;
  acumulacion: number;
  esPrincipal: boolean;
  ordenStrahler: 1 | 2 | 3;
  direccion: string;
  caudalEstimado_m3s: number;
  longitud_m: number;
}

export type BoundingBox = [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]

export interface ThematicLayerStats {
  min: number;
  mean: number;
  max: number;
  rutasPrincipales: number;
  rutasTotales: number;
}

export interface ThematicLayerResponse {
  parcelaId: string;
  simulacionId: string;
  variable: ThematicVariable;
  variableLabel: string;
  unidad: string;
  descripcion: string;
  bbox: BoundingBox;
  /** URL de imagen PNG georreferenciada (data URL en modo mock o URL del backend) */
  rasterUrl: string;
  parcelPolygon: Feature<Polygon, { id: string; nombre: string; areaHa: number }>;
  flowPaths: FeatureCollection<LineString, FlowPathProperties>;
  legend: LegendItem[];
  stats: ThematicLayerStats;
  generatedAt: string;
  fuente: 'estimated';
}

// ─── Tipos para Mapas de Riesgo de Inundación y Erosión (RF-08 /riesgos) ──────

export type RiskType = 'flood' | 'erosion';

export type RiskLevelKey = 'muy_bajo' | 'bajo' | 'moderado' | 'alto' | 'muy_alto';

export interface RiskThresholds {
  bajoMin: number;
  moderadoMin: number;
  altoMin: number;
  muyAltoMin: number;
}

export interface RiskZoneProperties {
  id: string;
  valor: number;
  areaHa: number;
  nivel: RiskLevelKey;
  color: string;
  etiquetaNivel: string;
  sector: string;
}

export interface OverflowPoint {
  id: string;
  nombre: string;
  ubicacion: string;
  coordenadas: [number, number]; // [lng, lat]
  valorEstimado: number;
  caudalDesborde_m3s: number;
  severidad: 'moderado' | 'alto' | 'muy_alto';
  descripcion: string;
}

export interface NeighborAffectedParcel {
  id: string;
  nombre: string;
  orientacion: string;
  superficieAfectada_ha: number;
  nivelRiesgo: RiskLevelKey;
  observacion: string;
  centro: [number, number]; // [lng, lat]
  geometry: Polygon;
}

export interface RiskLevelStat {
  nivel: RiskLevelKey;
  label: string;
  color: string;
  rango: string;
  areaHa: number;
  porcentaje: number;
}

export interface RiskMapResponse {
  parcelaId: string;
  parcelaNombre: string;
  areaTotal_ha: number;
  simulacionId: string;
  tipo: RiskType;
  titulo: string;
  unidad: string;
  descripcion: string;
  bbox: BoundingBox;
  defaultThresholds: RiskThresholds;
  parcelPolygon: Feature<Polygon, { id: string; nombre: string; areaHa: number }>;
  riskZones: FeatureCollection<Polygon, RiskZoneProperties>;
  overflowPoints: OverflowPoint[];
  overflowPointsGeoJson: FeatureCollection<Point, OverflowPoint>;
  neighborParcels: NeighborAffectedParcel[];
  neighborParcelsGeoJson: FeatureCollection<
    Polygon,
    {
      id: string;
      nombre: string;
      orientacion: string;
      superficieAfectada_ha: number;
      nivelRiesgo: RiskLevelKey;
    }
  >;
  generatedAt: string;
  fuente: 'estimated';
}

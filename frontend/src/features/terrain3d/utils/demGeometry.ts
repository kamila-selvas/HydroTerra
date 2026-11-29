import type {
  DemMeshDataset,
  InspectedTerrainPoint,
  TerrainViewMode,
} from '@/features/terrain3d/types/terrain.types';
import { azimuthToCardinal } from '@/features/terrain3d/utils/colorRamps';

export const WORLD_HORIZONTAL_SPAN = 14;
/** Escala base para que relieves agrícolas suaves sigan siendo legibles en 1.0x */
const BASE_VERTICAL_BOOST = 2.2;

export interface WorldDimensions {
  widthMeters: number;
  heightMeters: number;
  worldWidth: number;
  worldDepth: number;
  horizontalScale: number;
}

export function computeWorldDimensions(bounds: [number, number, number, number]): WorldDimensions {
  const [minLon, minLat, maxLon, maxLat] = bounds;
  const centerLat = (minLat + maxLat) / 2;
  const metersPerDegLon = 111320 * Math.cos((centerLat * Math.PI) / 180);
  const metersPerDegLat = 110540;

  const widthMeters = Math.max(10, (maxLon - minLon) * metersPerDegLon);
  const heightMeters = Math.max(10, (maxLat - minLat) * metersPerDegLat);
  const horizontalScale = WORLD_HORIZONTAL_SPAN / Math.max(widthMeters, heightMeters);

  return {
    widthMeters,
    heightMeters,
    worldWidth: widthMeters * horizontalScale,
    worldDepth: heightMeters * horizontalScale,
    horizontalScale,
  };
}

export function isNoDataValue(value: number, noDataValue: number | null): boolean {
  if (!Number.isFinite(value)) return true;
  if (noDataValue === null) return false;
  return Math.abs(value - noDataValue) < 1e-6;
}

export function gridIndexToLonLat(
  row: number,
  col: number,
  rows: number,
  cols: number,
  bounds: [number, number, number, number],
): [number, number] {
  const [minLon, minLat, maxLon, maxLat] = bounds;
  const u = cols > 1 ? col / (cols - 1) : 0.5;
  const v = rows > 1 ? row / (rows - 1) : 0.5;
  const lon = minLon + u * (maxLon - minLon);
  const lat = maxLat - v * (maxLat - minLat); // row 0 es Norte (maxLat)
  return [lon, lat];
}

export function lonLatToGridFraction(
  lon: number,
  lat: number,
  rows: number,
  cols: number,
  bounds: [number, number, number, number],
): { rowF: number; colF: number; u: number; v: number } {
  const [minLon, minLat, maxLon, maxLat] = bounds;
  const u = (lon - minLon) / (maxLon - minLon || 1);
  const v = (maxLat - lat) / (maxLat - minLat || 1);
  return {
    u,
    v,
    colF: Math.max(0, Math.min(cols - 1, u * (cols - 1))),
    rowF: Math.max(0, Math.min(rows - 1, v * (rows - 1))),
  };
}

/**
 * Interpolación bilineal segura en la grilla DEM para correspondencia 2D ↔ 3D.
 */
export function sampleDemElevationAtLonLat(dem: DemMeshDataset, lon: number, lat: number): number {
  const { rows, cols, bounds, noDataValue } = dem.metadata;
  const { rowF, colF } = lonLatToGridFraction(lon, lat, rows, cols, bounds);

  const r0 = Math.floor(rowF);
  const c0 = Math.floor(colF);
  const r1 = Math.min(rows - 1, r0 + 1);
  const c1 = Math.min(cols - 1, c0 + 1);
  const dr = rowF - r0;
  const dc = colF - c0;

  const sample = (r: number, c: number) => {
    const val = dem.elevationsM[r * cols + c];
    return isNoDataValue(val, noDataValue) ? dem.stats.minElevationM : val;
  };

  const z00 = sample(r0, c0);
  const z01 = sample(r0, c1);
  const z10 = sample(r1, c0);
  const z11 = sample(r1, c1);

  const top = z00 * (1 - dc) + z01 * dc;
  const bottom = z10 * (1 - dc) + z11 * dc;
  return top * (1 - dr) + bottom * dr;
}

export function elevationToWorldY(
  elevationM: number,
  dem: DemMeshDataset,
  verticalExaggeration: number,
): number {
  const dims = computeWorldDimensions(dem.metadata.bounds);
  const reliefSpan = Math.max(1, dem.stats.reliefDeltaM);
  // Garantiza un relieve mínimo legible incluso en llanuras costeras, escalando proporcionalmente
  const effectiveVerticalFactor =
    dims.horizontalScale * BASE_VERTICAL_BOOST * verticalExaggeration * (reliefSpan < 10 ? 1.8 : 1);
  return (elevationM - dem.stats.minElevationM) * effectiveVerticalFactor;
}

export function lonLatToWorld(
  lon: number,
  lat: number,
  dem: DemMeshDataset,
  verticalExaggeration: number,
  yOffset = 0,
  explicitElevationM?: number,
): [number, number, number] {
  const dims = computeWorldDimensions(dem.metadata.bounds);
  const [minLon, minLat, maxLon, maxLat] = dem.metadata.bounds;
  const u = (lon - minLon) / (maxLon - minLon || 1);
  const v = (maxLat - lat) / (maxLat - minLat || 1);

  const x = (u - 0.5) * dims.worldWidth;
  const z = (v - 0.5) * dims.worldDepth;
  const elev = explicitElevationM ?? sampleDemElevationAtLonLat(dem, lon, lat);
  const y = elevationToWorldY(elev, dem, verticalExaggeration) + yOffset;
  return [x, y, z];
}

export function worldToLonLat(
  x: number,
  z: number,
  dem: DemMeshDataset,
): { lon: number; lat: number } {
  const dims = computeWorldDimensions(dem.metadata.bounds);
  const [minLon, minLat, maxLon, maxLat] = dem.metadata.bounds;
  const u = Math.max(0, Math.min(1, x / dims.worldWidth + 0.5));
  const v = Math.max(0, Math.min(1, z / dims.worldDepth + 0.5));
  return {
    lon: minLon + u * (maxLon - minLon),
    lat: maxLat - v * (maxLat - minLat),
  };
}

export function inspectTerrainAtLonLat(
  dem: DemMeshDataset,
  lon: number,
  lat: number,
  sourceView: TerrainViewMode,
): InspectedTerrainPoint {
  const { rows, cols, bounds, noDataValue } = dem.metadata;
  const { rowF, colF } = lonLatToGridFraction(lon, lat, rows, cols, bounds);
  const row = Math.round(rowF);
  const col = Math.round(colF);
  const idx = row * cols + col;

  const rawElev = dem.elevationsM[idx];
  const elevationM = isNoDataValue(rawElev, noDataValue) ? dem.stats.meanElevationM : rawElev;
  const slopePct = dem.slopesPct[idx] ?? 0;
  const slopeDeg = dem.slopesDeg[idx] ?? 0;
  const aspectDeg = dem.aspectsDeg[idx] ?? 0;
  const flowAccumulationNorm = dem.flowAccumulationNorm[idx] ?? 0;

  const accumulationClass: InspectedTerrainPoint['accumulationClass'] =
    flowAccumulationNorm >= 0.65 ? 'Alta' : flowAccumulationNorm >= 0.3 ? 'Media' : 'Baja';

  return {
    lon,
    lat,
    row,
    col,
    elevationM: Number(elevationM.toFixed(2)),
    slopePct: Number(slopePct.toFixed(2)),
    slopeDeg: Number(slopeDeg.toFixed(2)),
    aspectDeg: Number(aspectDeg.toFixed(1)),
    aspectCardinal: azimuthToCardinal(aspectDeg),
    flowAccumulationNorm: Number(flowAccumulationNorm.toFixed(3)),
    accumulationClass,
    insideParcel: dem.insideParcelMask[idx] ?? false,
    sourceView,
  };
}

export function haversineMeters(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const R = 6371000;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function pointInRing(lon: number, lat: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

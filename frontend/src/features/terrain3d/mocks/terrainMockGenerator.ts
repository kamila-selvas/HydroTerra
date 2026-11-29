import type { Feature, FeatureCollection, LineString, Polygon } from 'geojson';
import type { Parcel } from '@/shared/types/domain.types';
import {
  DEFAULT_SCIENTIFIC_UNITS,
  type ConvergenceZone,
  type DemMeshDataset,
  type DepressionZone,
  type FlowVectorSample,
  type ReliefZoneMarker,
  type RunoffRoute,
  type SlopeClassSummary,
  type TopographicAnalysisDataset,
} from '@/features/terrain3d/types/terrain.types';
import { SLOPE_CLASS_PALETTE, azimuthToCardinal } from '@/features/terrain3d/utils/colorRamps';
import {
  computeWorldDimensions,
  gridIndexToLonLat,
  haversineMeters,
  pointInRing,
} from '@/features/terrain3d/utils/demGeometry';

const GRID_ROWS = 45;
const GRID_COLS = 45;
const NO_DATA_VALUE = -9999;

interface TerrainProfileSeed {
  reliefAmplitudeM: number;
  tiltEastM: number;
  tiltSouthM: number;
  ridgeWeight: number;
  channelDepthM: number;
  channelCenterU: number;
  depressionCenters: Array<{ u: number; v: number; radius: number; depthM: number; label: string }>;
  phaseA: number;
  phaseB: number;
}

const KNOWN_PARCEL_PROFILES: Record<string, TerrainProfileSeed> = {
  'parc-001': {
    // Valle de la Frailesca (Villaflores): relieve agrícola moderado con vaguada central
    reliefAmplitudeM: 18,
    tiltEastM: -6.5,
    tiltSouthM: -11.5,
    ridgeWeight: 4.8,
    channelDepthM: 5.2,
    channelCenterU: 0.56,
    depressionCenters: [
      { u: 0.63, v: 0.68, radius: 0.12, depthM: 2.4, label: 'Depresión Sur-Este (vaguada)' },
      { u: 0.34, v: 0.54, radius: 0.1, depthM: 1.7, label: 'Microdepresión Oeste' },
    ],
    phaseA: 0.7,
    phaseB: 1.4,
  },
  'parc-002': {
    // Ladera cafetalera norte de Tapachula: pendiente marcada con cárcavas convergentes
    reliefAmplitudeM: 46,
    tiltEastM: -18.0,
    tiltSouthM: -34.0,
    ridgeWeight: 11.5,
    channelDepthM: 9.8,
    channelCenterU: 0.48,
    depressionCenters: [
      { u: 0.52, v: 0.76, radius: 0.11, depthM: 3.1, label: 'Hondonada baja de ladera' },
    ],
    phaseA: 1.9,
    phaseB: 0.6,
  },
  'parc-003': {
    // Llanura costera de Mazatán: relieve suave con hondonadas someras
    reliefAmplitudeM: 7.5,
    tiltEastM: -2.4,
    tiltSouthM: -4.2,
    ridgeWeight: 2.1,
    channelDepthM: 2.2,
    channelCenterU: 0.44,
    depressionCenters: [
      { u: 0.46, v: 0.62, radius: 0.14, depthM: 1.35, label: 'Bajo de drenaje lento Central' },
      { u: 0.7, v: 0.42, radius: 0.11, depthM: 0.95, label: 'Depresión somera Este' },
    ],
    phaseA: 2.5,
    phaseB: 2.1,
  },
  'parc-004': {
    // Valle agrícola Ocozocoautla: lomerío doble convergiendo hacia el centro-sur
    reliefAmplitudeM: 26,
    tiltEastM: 4.5,
    tiltSouthM: -18.0,
    ridgeWeight: 8.2,
    channelDepthM: 7.4,
    channelCenterU: 0.5,
    depressionCenters: [
      { u: 0.51, v: 0.71, radius: 0.12, depthM: 2.6, label: 'Depresión de fondo de valle' },
      { u: 0.28, v: 0.36, radius: 0.09, depthM: 1.5, label: 'Hondonada Noroeste' },
    ],
    phaseA: 1.1,
    phaseB: 2.8,
  },
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getProfileForParcel(parcel: Parcel): TerrainProfileSeed {
  if (KNOWN_PARCEL_PROFILES[parcel.id]) {
    return KNOWN_PARCEL_PROFILES[parcel.id];
  }
  const seed = hashString(parcel.id);
  const amp = 12 + (seed % 24);
  return {
    reliefAmplitudeM: amp,
    tiltEastM: ((seed % 11) - 5) * 1.4,
    tiltSouthM: -(amp * 0.55),
    ridgeWeight: amp * 0.26,
    channelDepthM: amp * 0.24,
    channelCenterU: 0.38 + ((seed % 25) / 100),
    depressionCenters: [
      { u: 0.54, v: 0.66, radius: 0.12, depthM: 1.9, label: 'Depresión demostrativa principal' },
    ],
    phaseA: (seed % 31) / 10,
    phaseB: ((seed >> 4) % 31) / 10,
  };
}

function computePaddedBounds(parcel: Parcel): [number, number, number, number] {
  const ring = parcel.geometry.coordinates[0] ?? [];
  if (ring.length === 0) {
    const [lon, lat] = parcel.center;
    return [lon - 0.003, lat - 0.003, lon + 0.003, lat + 0.003];
  }
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const padLon = Math.max(0.0004, (maxLon - minLon) * 0.14);
  const padLat = Math.max(0.0004, (maxLat - minLat) * 0.14);
  return [minLon - padLon, minLat - padLat, maxLon + padLon, maxLat + padLat];
}

function makeCirclePolygon(
  centerLon: number,
  centerLat: number,
  radiusMeters: number,
  steps = 18,
): Polygon {
  const degLat = radiusMeters / 110540;
  const degLon = radiusMeters / (111320 * Math.cos((centerLat * Math.PI) / 180));
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    ring.push([
      Number((centerLon + Math.cos(angle) * degLon).toFixed(6)),
      Number((centerLat + Math.sin(angle) * degLat).toFixed(6)),
    ]);
  }
  return { type: 'Polygon', coordinates: [ring] };
}

/**
 * Extrae curvas de nivel mediante Marching Squares simple sobre la grilla DEM.
 */
function buildContourLines(
  elevationsM: number[],
  rows: number,
  cols: number,
  bounds: [number, number, number, number],
  minElev: number,
  maxElev: number,
): FeatureCollection<LineString, { elevationM: number; isMajor: boolean }> {
  const span = Math.max(1, maxElev - minElev);
  const rawStep = span / 10;
  const step = rawStep >= 5 ? Math.round(rawStep) : rawStep >= 2 ? 2 : rawStep >= 1 ? 1 : 0.5;
  const startLevel = Math.ceil(minElev / step) * step;

  const features: Array<Feature<LineString, { elevationM: number; isMajor: boolean }>> = [];
  let levelIdx = 0;

  for (let level = startLevel; level < maxElev; level += step) {
    const isMajor = levelIdx % 3 === 0;
    levelIdx++;
    const segments: Array<[[number, number], [number, number]]> = [];

    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const z00 = elevationsM[r * cols + c];
        const z10 = elevationsM[r * cols + (c + 1)];
        const z11 = elevationsM[(r + 1) * cols + (c + 1)];
        const z01 = elevationsM[(r + 1) * cols + c];

        if (
          z00 === NO_DATA_VALUE ||
          z10 === NO_DATA_VALUE ||
          z11 === NO_DATA_VALUE ||
          z01 === NO_DATA_VALUE
        ) {
          continue;
        }

        const crossings: [number, number][] = [];
        const interp = (a: number, b: number) => (level - a) / (b - a || 1e-9);

        // Top edge (00 -> 10)
        if ((z00 < level) !== (z10 < level)) {
          const t = interp(z00, z10);
          crossings.push(gridIndexToLonLat(r, c + t, rows, cols, bounds));
        }
        // Right edge (10 -> 11)
        if ((z10 < level) !== (z11 < level)) {
          const t = interp(z10, z11);
          crossings.push(gridIndexToLonLat(r + t, c + 1, rows, cols, bounds));
        }
        // Bottom edge (01 -> 11)
        if ((z01 < level) !== (z11 < level)) {
          const t = interp(z01, z11);
          crossings.push(gridIndexToLonLat(r + 1, c + t, rows, cols, bounds));
        }
        // Left edge (00 -> 01)
        if ((z00 < level) !== (z01 < level)) {
          const t = interp(z00, z01);
          crossings.push(gridIndexToLonLat(r + t, c, rows, cols, bounds));
        }

        if (crossings.length === 2) {
          segments.push([crossings[0], crossings[1]]);
        } else if (crossings.length === 4) {
          segments.push([crossings[0], crossings[1]]);
          segments.push([crossings[2], crossings[3]]);
        }
      }
    }

    // Encadenar segmentos contiguos en polilíneas compactas
    const used = new Uint8Array(segments.length);
    const keyOf = (pt: [number, number]) => `${pt[0].toFixed(6)},${pt[1].toFixed(6)}`;
    const adjacency = new Map<string, number[]>();

    for (let i = 0; i < segments.length; i++) {
      const k1 = keyOf(segments[i][0]);
      const k2 = keyOf(segments[i][1]);
      if (!adjacency.has(k1)) adjacency.set(k1, []);
      if (!adjacency.has(k2)) adjacency.set(k2, []);
      adjacency.get(k1)!.push(i);
      adjacency.get(k2)!.push(i);
    }

    for (let i = 0; i < segments.length; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const line: [number, number][] = [segments[i][0], segments[i][1]];

      // Extender hacia adelante
      let extended = true;
      while (extended) {
        extended = false;
        const tailKey = keyOf(line[line.length - 1]);
        const candidates = adjacency.get(tailKey) ?? [];
        for (const nextIdx of candidates) {
          if (used[nextIdx]) continue;
          const seg = segments[nextIdx];
          used[nextIdx] = 1;
          if (keyOf(seg[0]) === tailKey) {
            line.push(seg[1]);
          } else {
            line.push(seg[0]);
          }
          extended = true;
          break;
        }
      }

      if (line.length >= 3) {
        features.push({
          type: 'Feature',
          properties: {
            elevationM: Number(level.toFixed(1)),
            isMajor,
          },
          geometry: {
            type: 'LineString',
            coordinates: line.map(([lon, lat]) => [Number(lon.toFixed(6)), Number(lat.toFixed(6))]),
          },
        });
      }
    }
  }

  return { type: 'FeatureCollection', features };
}

export interface GeneratedTerrainBundle {
  dem: DemMeshDataset;
  analysis: TopographicAnalysisDataset;
}

const bundleCache = new Map<string, GeneratedTerrainBundle>();

/**
 * Genera de manera 100% determinística un DEM demostrativo y sus derivados topográficos RF-05
 * (pendiente, aspecto, dirección D8, acumulación, rutas de escurrimiento, zonas altas/bajas,
 * depresiones y convergencia) con correspondencia espacial exacta respecto a la parcela.
 */
export function generateDeterministicTerrainForParcel(parcel: Parcel): GeneratedTerrainBundle {
  const cacheKey = `${parcel.id}:${parcel.updatedAt}:${parcel.elevationMsl}`;
  const cached = bundleCache.get(cacheKey);
  if (cached) return cached;

  const profile = getProfileForParcel(parcel);
  const bounds = computePaddedBounds(parcel);
  const dims = computeWorldDimensions(bounds);
  const cellX = dims.widthMeters / (GRID_COLS - 1);
  const cellY = dims.heightMeters / (GRID_ROWS - 1);
  const resolutionMeters = Number(((cellX + cellY) / 2).toFixed(2));
  const parcelRing = parcel.geometry.coordinates[0] ?? [];

  const totalCells = GRID_ROWS * GRID_COLS;
  const elevationsM = new Array<number>(totalCells);
  const insideParcelMask = new Array<boolean>(totalCells);

  let minElev = Infinity;
  let maxElev = -Infinity;
  let sumElev = 0;
  let validCellCount = 0;
  let noDataCellCount = 0;

  for (let r = 0; r < GRID_ROWS; r++) {
    const v = r / (GRID_ROWS - 1);
    for (let c = 0; c < GRID_COLS; c++) {
      const u = c / (GRID_COLS - 1);
      const idx = r * GRID_COLS + c;
      const [lon, lat] = gridIndexToLonLat(r, c, GRID_ROWS, GRID_COLS, bounds);
      const inside = parcelRing.length >= 3 ? pointInRing(lon, lat, parcelRing) : true;
      insideParcelMask[idx] = inside;

      // Incluir esquinas extremas fuera de parcela como NoData solo en 4 celdas de borde
      // para validar explícitamente el manejo de NoData en el contrato
      const isCornerNoData =
        !inside &&
        ((r === 0 && c === 0) ||
          (r === 0 && c === GRID_COLS - 1) ||
          (r === GRID_ROWS - 1 && c === 0) ||
          (r === GRID_ROWS - 1 && c === GRID_COLS - 1));

      if (isCornerNoData) {
        elevationsM[idx] = NO_DATA_VALUE;
        noDataCellCount++;
        continue;
      }

      // Superficie topográfica base (pendiente regional + lomerío + vaguada de drenaje)
      const tilt = (u - 0.5) * profile.tiltEastM + (v - 0.5) * profile.tiltSouthM;
      const ridge =
        Math.sin(u * Math.PI * 2.1 + profile.phaseA) *
          Math.cos(v * Math.PI * 1.4 + profile.phaseB) *
          (profile.ridgeWeight * 0.55) +
        Math.cos((u * 1.3 - v * 0.9) * Math.PI + profile.phaseA) * (profile.ridgeWeight * 0.35);

      // Vaguada principal curvada que guía el drenaje hacia el sur
      const channelAxisU = profile.channelCenterU + Math.sin(v * Math.PI * 1.25) * 0.08;
      const distToChannel = Math.abs(u - channelAxisU);
      const primaryChannel =
        -profile.channelDepthM * Math.exp(-(distToChannel * distToChannel) / 0.028) * (0.45 + 0.55 * v);

      // Tributario secundario desde el oeste-noroeste
      const tribAxisU = 0.22 + v * 0.42;
      const distToTrib = Math.abs(u - tribAxisU);
      const secondaryChannel =
        v < 0.72
          ? -(profile.channelDepthM * 0.48) * Math.exp(-(distToTrib * distToTrib) / 0.018)
          : 0;

      // Depresiones locales explícitas
      let depressionOffset = 0;
      for (const dep of profile.depressionCenters) {
        const du = u - dep.u;
        const dv = v - dep.v;
        const d2 = du * du + dv * dv;
        depressionOffset -= dep.depthM * Math.exp(-d2 / (dep.radius * dep.radius * 0.55));
      }

      const z = parcel.elevationMsl + tilt + ridge + primaryChannel + secondaryChannel + depressionOffset;
      elevationsM[idx] = Number(z.toFixed(2));
      validCellCount++;
      sumElev += z;
      if (z < minElev) minElev = z;
      if (z > maxElev) maxElev = z;
    }
  }

  const safeElev = (r: number, c: number, fallback: number): number => {
    const rr = Math.max(0, Math.min(GRID_ROWS - 1, r));
    const cc = Math.max(0, Math.min(GRID_COLS - 1, c));
    const val = elevationsM[rr * GRID_COLS + cc];
    return val === NO_DATA_VALUE ? fallback : val;
  };

  // Pendiente (% y °) y Orientación (Aspecto) mediante diferencias centrales
  const slopesPct = new Array<number>(totalCells).fill(0);
  const slopesDeg = new Array<number>(totalCells).fill(0);
  const aspectsDeg = new Array<number>(totalCells).fill(0);

  let sumSlope = 0;
  let maxSlope = 0;
  let slopeCount = 0;
  const slopeBuckets = { flat: 0, gentle: 0, moderate: 0, steep: 0, 'very-steep': 0 };

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = r * GRID_COLS + c;
      const centerZ = elevationsM[idx];
      if (centerZ === NO_DATA_VALUE) continue;

      const zW = safeElev(r, c - 1, centerZ);
      const zE = safeElev(r, c + 1, centerZ);
      const zN = safeElev(r - 1, c, centerZ);
      const zS = safeElev(r + 1, c, centerZ);

      const dzdx = (zE - zW) / (2 * cellX);
      // En grilla: +r va hacia el sur (-Y geográfico)
      const dzdyNorth = (zN - zS) / (2 * cellY);

      const gradMag = Math.hypot(dzdx, dzdyNorth);
      const slopePctVal = gradMag * 100;
      const slopeDegVal = (Math.atan(gradMag) * 180) / Math.PI;

      // Dirección de máxima caída (downslope azimuth: 0° = Norte, 90° = Este)
      const downX = -dzdx;
      const downY = -dzdyNorth;
      const azimuth = ((Math.atan2(downX, downY) * 180) / Math.PI + 360) % 360;

      slopesPct[idx] = Number(slopePctVal.toFixed(2));
      slopesDeg[idx] = Number(slopeDegVal.toFixed(2));
      aspectsDeg[idx] = Number(azimuth.toFixed(1));

      if (insideParcelMask[idx]) {
        sumSlope += slopePctVal;
        slopeCount++;
        if (slopePctVal > maxSlope) maxSlope = slopePctVal;

        if (slopePctVal < 3) slopeBuckets.flat++;
        else if (slopePctVal < 8) slopeBuckets.gentle++;
        else if (slopePctVal < 15) slopeBuckets.moderate++;
        else if (slopePctVal < 25) slopeBuckets.steep++;
        else slopeBuckets['very-steep']++;
      }
    }
  }

  // Dirección de flujo D8 y acumulación real sobre la grilla
  const d8Target = new Int32Array(totalCells).fill(-1);
  const d8Azimuth = new Float32Array(totalCells).fill(180);
  const neighbors = [
    { dr: -1, dc: 0, dist: cellY, az: 0 },
    { dr: -1, dc: 1, dist: Math.hypot(cellX, cellY), az: 45 },
    { dr: 0, dc: 1, dist: cellX, az: 90 },
    { dr: 1, dc: 1, dist: Math.hypot(cellX, cellY), az: 135 },
    { dr: 1, dc: 0, dist: cellY, az: 180 },
    { dr: 1, dc: -1, dist: Math.hypot(cellX, cellY), az: 225 },
    { dr: 0, dc: -1, dist: cellX, az: 270 },
    { dr: -1, dc: -1, dist: Math.hypot(cellX, cellY), az: 315 },
  ];

  const validIndices: number[] = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const idx = r * GRID_COLS + c;
      const z = elevationsM[idx];
      if (z === NO_DATA_VALUE) continue;
      validIndices.push(idx);

      let bestSlope = 0;
      let bestTarget = -1;
      let bestAz = aspectsDeg[idx];

      for (const n of neighbors) {
        const nr = r + n.dr;
        const nc = c + n.dc;
        if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) continue;
        const nIdx = nr * GRID_COLS + nc;
        const nz = elevationsM[nIdx];
        if (nz === NO_DATA_VALUE) continue;
        const dropSlope = (z - nz) / n.dist;
        if (dropSlope > bestSlope) {
          bestSlope = dropSlope;
          bestTarget = nIdx;
          bestAz = n.az;
        }
      }
      d8Target[idx] = bestTarget;
      d8Azimuth[idx] = bestAz;
    }
  }

  // Acumulación topológica ordenando celdas de mayor a menor elevación
  validIndices.sort((a, b) => elevationsM[b] - elevationsM[a]);
  const rawAccum = new Float32Array(totalCells).fill(1);
  const inflowCount = new Uint8Array(totalCells);
  let maxRawAccum = 1;

  for (const idx of validIndices) {
    const target = d8Target[idx];
    if (target >= 0) {
      rawAccum[target] += rawAccum[idx];
      inflowCount[target] += 1;
      if (rawAccum[target] > maxRawAccum) {
        maxRawAccum = rawAccum[target];
      }
    }
  }

  const logMax = Math.log1p(maxRawAccum);
  const flowAccumulationNorm = new Array<number>(totalCells).fill(0);
  for (let i = 0; i < totalCells; i++) {
    if (elevationsM[i] === NO_DATA_VALUE) continue;
    flowAccumulationNorm[i] = Number((Math.log1p(rawAccum[i]) / (logMax || 1)).toFixed(3));
  }

  // Vectores de dirección de flujo muestreados uniformemente (evitando saturación visual)
  const flowVectors: FlowVectorSample[] = [];
  for (let r = 3; r < GRID_ROWS - 3; r += 4) {
    for (let c = 3; c < GRID_COLS - 3; c += 4) {
      const idx = r * GRID_COLS + c;
      if (!insideParcelMask[idx] || elevationsM[idx] === NO_DATA_VALUE) continue;
      const [lon, lat] = gridIndexToLonLat(r, c, GRID_ROWS, GRID_COLS, bounds);
      const dir = d8Azimuth[idx];
      flowVectors.push({
        id: `fv-${r}-${c}`,
        position: [Number(lon.toFixed(6)), Number(lat.toFixed(6))],
        elevationM: elevationsM[idx],
        directionDeg: dir,
        cardinalLabel: azimuthToCardinal(dir),
        magnitude: Math.min(1, Math.max(0.2, slopesPct[idx] / (maxSlope || 15))),
      });
    }
  }

  // Trazado de rutas principales y secundarias siguiendo flujo D8 hacia abajo
  const traceRouteFrom = (
    startR: number,
    startC: number,
    id: string,
    name: string,
    order: 'primary' | 'secondary',
  ): RunoffRoute | null => {
    let curr = startR * GRID_COLS + startC;
    const visited = new Set<number>();
    const coords: [number, number][] = [];
    const profilePts: Array<{ distanceM: number; elevationM: number }> = [];
    let totalLength = 0;

    while (curr >= 0 && !visited.has(curr) && coords.length < 70) {
      visited.add(curr);
      const r = Math.floor(curr / GRID_COLS);
      const c = curr % GRID_COLS;
      const elev = elevationsM[curr];
      if (elev === NO_DATA_VALUE) break;
      const [lon, lat] = gridIndexToLonLat(r, c, GRID_ROWS, GRID_COLS, bounds);
      if (coords.length > 0) {
        const prev = coords[coords.length - 1];
        totalLength += haversineMeters(prev[0], prev[1], lon, lat);
      }
      coords.push([Number(lon.toFixed(6)), Number(lat.toFixed(6))]);
      profilePts.push({
        distanceM: Number(totalLength.toFixed(1)),
        elevationM: Number(elev.toFixed(2)),
      });
      curr = d8Target[curr];
    }

    if (coords.length < 4) return null;
    const startElev = profilePts[0].elevationM;
    const endElev = profilePts[profilePts.length - 1].elevationM;
    const meanSlope = totalLength > 0 ? (Math.max(0, startElev - endElev) / totalLength) * 100 : 0;

    return {
      id,
      name,
      order,
      lengthMeters: Number(totalLength.toFixed(1)),
      meanSlopePct: Number(meanSlope.toFixed(2)),
      startElevationM: startElev,
      endElevationM: endElev,
      geometry: { type: 'LineString', coordinates: coords },
      elevationProfile: profilePts,
    };
  };

  const primaryStartCol = Math.round(profile.channelCenterU * (GRID_COLS - 1));
  const candidateStarts: Array<{
    r: number;
    c: number;
    id: string;
    name: string;
    order: 'primary' | 'secondary';
  }> = [
    {
      r: 5,
      c: Math.max(5, Math.min(GRID_COLS - 6, primaryStartCol)),
      id: `${parcel.id}-route-primary-1`,
      name: 'Cauce principal Norte → Sur',
      order: 'primary',
    },
    {
      r: 7,
      c: 10,
      id: `${parcel.id}-route-sec-1`,
      name: 'Trayectoria secundaria Oeste',
      order: 'secondary',
    },
    {
      r: 9,
      c: GRID_COLS - 11,
      id: `${parcel.id}-route-sec-2`,
      name: 'Trayectoria secundaria Este',
      order: 'secondary',
    },
  ];

  const runoffRoutes = candidateStarts
    .map((s) => traceRouteFrom(s.r, s.c, s.id, s.name, s.order))
    .filter((r): r is RunoffRoute => r !== null);

  // Zonas altas y bajas dentro de la parcela
  let highestIdx = -1;
  let lowestIdx = -1;
  for (let i = 0; i < totalCells; i++) {
    if (!insideParcelMask[i] || elevationsM[i] === NO_DATA_VALUE) continue;
    if (highestIdx === -1 || elevationsM[i] > elevationsM[highestIdx]) highestIdx = i;
    if (lowestIdx === -1 || elevationsM[i] < elevationsM[lowestIdx]) lowestIdx = i;
  }

  const highZones: ReliefZoneMarker[] = [];
  if (highestIdx >= 0) {
    const r = Math.floor(highestIdx / GRID_COLS);
    const c = highestIdx % GRID_COLS;
    const [lon, lat] = gridIndexToLonLat(r, c, GRID_ROWS, GRID_COLS, bounds);
    highZones.push({
      id: `${parcel.id}-high-1`,
      kind: 'high',
      label: 'Zona alta / divisoria local',
      center: [Number(lon.toFixed(6)), Number(lat.toFixed(6))],
      elevationM: elevationsM[highestIdx],
      estimatedAreaM2: Math.round(parcel.areaM2 * 0.08),
      polygon: makeCirclePolygon(lon, lat, Math.max(24, dims.widthMeters * 0.075)),
    });
  }

  const lowZones: ReliefZoneMarker[] = [];
  if (lowestIdx >= 0) {
    const r = Math.floor(lowestIdx / GRID_COLS);
    const c = lowestIdx % GRID_COLS;
    const [lon, lat] = gridIndexToLonLat(r, c, GRID_ROWS, GRID_COLS, bounds);
    lowZones.push({
      id: `${parcel.id}-low-1`,
      kind: 'low',
      label: 'Zona baja / salida topográfica',
      center: [Number(lon.toFixed(6)), Number(lat.toFixed(6))],
      elevationM: elevationsM[lowestIdx],
      estimatedAreaM2: Math.round(parcel.areaM2 * 0.09),
      polygon: makeCirclePolygon(lon, lat, Math.max(26, dims.widthMeters * 0.08)),
    });
  }

  // Depresiones locales
  const depressions: DepressionZone[] = profile.depressionCenters.map((dep, i) => {
    const r = Math.round(dep.v * (GRID_ROWS - 1));
    const c = Math.round(dep.u * (GRID_COLS - 1));
    const [lon, lat] = gridIndexToLonLat(r, c, GRID_ROWS, GRID_COLS, bounds);
    const idx = r * GRID_COLS + c;
    const radMeters = Math.max(18, dims.widthMeters * dep.radius * 0.45);
    return {
      id: `${parcel.id}-dep-${i + 1}`,
      label: dep.label,
      center: [Number(lon.toFixed(6)), Number(lat.toFixed(6))],
      minElevationM: elevationsM[idx] === NO_DATA_VALUE ? minElev : elevationsM[idx],
      depthMeters: dep.depthM,
      estimatedAreaM2: Math.round(Math.PI * radMeters * radMeters),
      polygon: makeCirclePolygon(lon, lat, radMeters),
    };
  });

  // Zonas de convergencia hídrica: celdas interiores con mayor acumulación y múltiples aportes
  const convergenceCandidates: Array<{ idx: number; score: number }> = [];
  for (let r = 4; r < GRID_ROWS - 4; r++) {
    for (let c = 4; c < GRID_COLS - 4; c++) {
      const idx = r * GRID_COLS + c;
      if (!insideParcelMask[idx] || elevationsM[idx] === NO_DATA_VALUE) continue;
      if (flowAccumulationNorm[idx] >= 0.55) {
        const score = flowAccumulationNorm[idx] + inflowCount[idx] * 0.12;
        convergenceCandidates.push({ idx, score });
      }
    }
  }
  convergenceCandidates.sort((a, b) => b.score - a.score);

  const convergenceZones: ConvergenceZone[] = [];
  const chosenGridPositions: Array<[number, number]> = [];
  for (const cand of convergenceCandidates) {
    if (convergenceZones.length >= 3) break;
    const r = Math.floor(cand.idx / GRID_COLS);
    const c = cand.idx % GRID_COLS;
    const tooClose = chosenGridPositions.some(([pr, pc]) => Math.hypot(r - pr, c - pc) < 8);
    if (tooClose) continue;
    chosenGridPositions.push([r, c]);

    const [lon, lat] = gridIndexToLonLat(r, c, GRID_ROWS, GRID_COLS, bounds);
    const radMeters = Math.max(20, dims.widthMeters * 0.065);
    const idxNum = convergenceZones.length + 1;
    convergenceZones.push({
      id: `${parcel.id}-conv-${idxNum}`,
      label:
        idxNum === 1
          ? 'Convergencia hídrica principal'
          : `Nodo de convergencia secundaria #${idxNum}`,
      center: [Number(lon.toFixed(6)), Number(lat.toFixed(6))],
      elevationM: elevationsM[cand.idx],
      contributingRoutes: Math.max(2, inflowCount[cand.idx] + (idxNum === 1 ? 1 : 0)),
      relativeIntensity: idxNum === 1 ? 'high' : idxNum === 2 ? 'medium' : 'low',
      estimatedAreaM2: Math.round(Math.PI * radMeters * radMeters),
      polygon: makeCirclePolygon(lon, lat, radMeters),
    });
  }

  // Distribución porcentual de clases de pendiente
  const denom = Math.max(1, slopeCount);
  const slopeDistribution: SlopeClassSummary[] = [
    {
      id: 'flat',
      label: 'Llano',
      rangePct: '0 – 3 %',
      rangeDeg: '0 – 1.7°',
      color: SLOPE_CLASS_PALETTE.flat,
      areaSharePct: Number(((slopeBuckets.flat / denom) * 100).toFixed(1)),
    },
    {
      id: 'gentle',
      label: 'Suave',
      rangePct: '3 – 8 %',
      rangeDeg: '1.7 – 4.6°',
      color: SLOPE_CLASS_PALETTE.gentle,
      areaSharePct: Number(((slopeBuckets.gentle / denom) * 100).toFixed(1)),
    },
    {
      id: 'moderate',
      label: 'Moderada',
      rangePct: '8 – 15 %',
      rangeDeg: '4.6 – 8.5°',
      color: SLOPE_CLASS_PALETTE.moderate,
      areaSharePct: Number(((slopeBuckets.moderate / denom) * 100).toFixed(1)),
    },
    {
      id: 'steep',
      label: 'Fuerte',
      rangePct: '15 – 25 %',
      rangeDeg: '8.5 – 14°',
      color: SLOPE_CLASS_PALETTE.steep,
      areaSharePct: Number(((slopeBuckets.steep / denom) * 100).toFixed(1)),
    },
    {
      id: 'very-steep',
      label: 'Muy fuerte',
      rangePct: '> 25 %',
      rangeDeg: '> 14°',
      color: SLOPE_CLASS_PALETTE['very-steep'],
      areaSharePct: Number(((slopeBuckets['very-steep'] / denom) * 100).toFixed(1)),
    },
  ];

  const contourLines = buildContourLines(
    elevationsM,
    GRID_ROWS,
    GRID_COLS,
    bounds,
    minElev,
    maxElev,
  );

  const dem: DemMeshDataset = {
    metadata: {
      id: `dem-demo-${parcel.id}`,
      parcelId: parcel.id,
      sourceName: `DEM Demostrativo (${parcel.referenceCode})`,
      crs: 'EPSG:4326',
      resolutionMeters,
      rows: GRID_ROWS,
      cols: GRID_COLS,
      noDataValue: NO_DATA_VALUE,
      bounds,
      units: DEFAULT_SCIENTIFIC_UNITS,
      capturedAt: parcel.updatedAt,
      provenance: 'estimated',
      provenanceNote:
        'Superficie DEM sintética determinística generada en cliente para demostración visual. No proviene de un levantamiento real ni de procesamiento geoespacial en servidor.',
      isDemoData: true,
    },
    stats: {
      minElevationM: Number(minElev.toFixed(1)),
      maxElevationM: Number(maxElev.toFixed(1)),
      meanElevationM: Number((sumElev / Math.max(1, validCellCount)).toFixed(1)),
      reliefDeltaM: Number((maxElev - minElev).toFixed(1)),
      meanSlopePct: Number((sumSlope / Math.max(1, slopeCount)).toFixed(1)),
      maxSlopePct: Number(maxSlope.toFixed(1)),
      validCellCount,
      noDataCellCount,
    },
    elevationsM,
    slopesPct,
    slopesDeg,
    aspectsDeg,
    flowAccumulationNorm,
    insideParcelMask,
  };

  const analysis: TopographicAnalysisDataset = {
    parcelId: parcel.id,
    crs: 'EPSG:4326',
    bounds,
    units: DEFAULT_SCIENTIFIC_UNITS,
    provenance: 'estimated',
    provenanceNote:
      'Capas topográficas y de flujo superficial (RF-05) derivadas en cliente a partir del DEM demostrativo. Sujetas a reemplazo por cálculo oficial en backend.',
    isDemoData: true,
    slopeDistribution,
    highZones,
    lowZones,
    contourLines,
    flowVectors,
    runoffRoutes,
    convergenceZones,
    depressions,
  };

  const bundle = { dem, analysis };
  bundleCache.set(cacheKey, bundle);
  return bundle;
}

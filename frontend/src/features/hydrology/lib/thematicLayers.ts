// ─── Generador determinista de capas temáticas (GeoJSON + PNG raster + BBox) ──
// Simula la respuesta que entregará el backend científico en
// GET /api/v1/simulations/{id}/layers (GeoJSON de rutas + capa PNG + BBox).
import type { Feature, FeatureCollection, LineString, Polygon } from 'geojson';
import type { Parcel } from '@/shared/types/domain.types';
import type {
  BoundingBox,
  FlowPathProperties,
  SimulationRecord,
  ThematicLayerResponse,
  ThematicLayerStats,
  ThematicVariable,
  ThematicVariableMeta,
} from '../types';

export const THEMATIC_VARIABLES: Record<ThematicVariable, ThematicVariableMeta> = {
  flow_direction: {
    key: 'flow_direction',
    label: 'Dirección de flujo',
    shortLabel: 'Dirección',
    unit: 'Azimut D8 (°)',
    description:
      'Orientación preferente del escurrimiento superficial derivada del modelo digital de elevaciones (algoritmo D8).',
    colors: ['#0284C7', '#0D9488', '#16A34A', '#CA8A04', '#EA580C', '#DC2626', '#9333EA', '#2563EB'],
    legend: [
      { label: 'Norte / Noreste (N–NE)', range: '0° – 67°', color: '#0284C7', pattern: 'solid' },
      { label: 'Este / Sureste (E–SE)', range: '68° – 157°', color: '#16A34A', pattern: 'solid' },
      { label: 'Sur / Suroeste (S–SO)', range: '158° – 247°', color: '#EA580C', pattern: 'diagonal' },
      { label: 'Oeste / Noroeste (O–NO)', range: '248° – 360°', color: '#9333EA', pattern: 'cross' },
    ],
  },
  flow_accumulation: {
    key: 'flow_accumulation',
    label: 'Acumulación de flujo',
    shortLabel: 'Acumulación',
    unit: 'celdas aportantes',
    description:
      'Número acumulado de celdas aguas arriba que drenan hacia cada punto del terreno e identifican la red de drenaje.',
    colors: ['#EFF6FF', '#BFDBFE', '#60A5FA', '#2563EB', '#1E3A8A'],
    legend: [
      { label: 'Cabecera / flujo laminar', range: '0 – 150', color: '#DBEAFE', pattern: 'solid' },
      { label: 'Concentración incipiente', range: '151 – 500', color: '#60A5FA', pattern: 'solid' },
      { label: 'Canal tributario', range: '501 – 1,200', color: '#2563EB', pattern: 'diagonal' },
      { label: 'Cauce colector principal', range: '> 1,200', color: '#1E3A8A', pattern: 'cross' },
    ],
  },
  slope: {
    key: 'slope',
    label: 'Pendientes',
    shortLabel: 'Pendientes',
    unit: '%',
    description:
      'Gradiente topográfico superficial que regula la velocidad del flujo y el potencial erosivo en surcos.',
    colors: ['#DCFCE7', '#86EFAC', '#FDE047', '#FB923C', '#DC2626'],
    legend: [
      { label: 'Plana a muy suave', range: '0 – 2 %', color: '#86EFAC', pattern: 'solid' },
      { label: 'Suave', range: '2 – 5 %', color: '#BEF264', pattern: 'solid' },
      { label: 'Moderada', range: '5 – 12 %', color: '#FDE047', pattern: 'solid' },
      { label: 'Fuerte', range: '12 – 20 %', color: '#FB923C', pattern: 'diagonal' },
      { label: 'Escarpada', range: '> 20 %', color: '#DC2626', pattern: 'cross' },
    ],
  },
  runoff_concentration: {
    key: 'runoff_concentration',
    label: 'Concentración de escurrimiento',
    shortLabel: 'Concentración',
    unit: 'mm eq.',
    description:
      'Zonas de convergencia del escurrimiento donde se reúne la lámina generada en laderas hacia micro-depresiones y drenes.',
    colors: ['#ECFDF5', '#6EE7B7', '#14B8A6', '#0284C7', '#1D4ED8'],
    legend: [
      { label: 'Baja dispersión', range: '0 – 15 mm', color: '#A7F3D0', pattern: 'solid' },
      { label: 'Moderada', range: '15 – 40 mm', color: '#2DD4BF', pattern: 'solid' },
      { label: 'Alta convergencia', range: '40 – 80 mm', color: '#0284C7', pattern: 'diagonal' },
      { label: 'Muy alta (foco hídrico)', range: '> 80 mm', color: '#1D4ED8', pattern: 'cross' },
    ],
  },
  runoff_level: {
    key: 'runoff_level',
    label: 'Nivel de escurrimiento',
    shortLabel: 'Nivel',
    unit: 'cm',
    description:
      'Tirante superficial estimado del escurrimiento durante el pico del evento simulado para identificar riesgo de encharcamiento.',
    colors: ['#FEF9C3', '#FDE047', '#F59E0B', '#EA580C', '#B91C1C'],
    legend: [
      { label: 'Muy bajo (película)', range: '0 – 2 cm', color: '#FEF08A', pattern: 'solid' },
      { label: 'Bajo', range: '2 – 6 cm', color: '#FBBF24', pattern: 'solid' },
      { label: 'Moderado', range: '6 – 12 cm', color: '#F97316', pattern: 'diagonal' },
      { label: 'Alto (encharcamiento)', range: '> 12 cm', color: '#B91C1C', pattern: 'cross' },
    ],
  },
};

export const THEMATIC_VARIABLE_LIST: ThematicVariableMeta[] = [
  THEMATIC_VARIABLES.flow_direction,
  THEMATIC_VARIABLES.flow_accumulation,
  THEMATIC_VARIABLES.slope,
  THEMATIC_VARIABLES.runoff_concentration,
  THEMATIC_VARIABLES.runoff_level,
];

function computeBbox(ring: [number, number][]): BoundingBox {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of ring) {
    if (lng < minLng) minLng = lng;
    if (lat < minLat) minLat = lat;
    if (lng > maxLng) maxLng = lng;
    if (lat > maxLat) maxLat = lat;
  }
  return [minLng, minLat, maxLng, maxLat];
}

function pointInRing(x: number, y: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function interpolateRamp(colors: readonly string[], t: number): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  if (colors.length === 1) return hexToRgb(colors[0]);
  const scaled = clamped * (colors.length - 1);
  const idx = Math.min(colors.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const c0 = hexToRgb(colors[idx]);
  const c1 = hexToRgb(colors[idx + 1]);
  return [
    Math.round(c0[0] + (c1[0] - c0[0]) * frac),
    Math.round(c0[1] + (c1[1] - c0[1]) * frac),
    Math.round(c0[2] + (c1[2] - c0[2]) * frac),
  ];
}

/**
 * Evaluador escalar determinista [0..1] por variable temática dentro de la parcela.
 * Modela un thalweg diagonal realista con convergencia hacia la salida sureste/suroeste.
 */
function evaluateFieldValue(
  u: number, // [0..1] oeste -> este
  v: number, // [0..1] norte -> sur
  variable: ThematicVariable,
  phase: number,
  runoffIntensityFactor: number,
  slopeFactor: number,
): number {
  // Eje del cauce colector principal serpenteando de NW (0.18, 0.14) a SE (0.82, 0.88)
  const channelU = 0.2 + 0.62 * v + 0.08 * Math.sin(v * Math.PI * 2 + phase * Math.PI);
  const distMain = Math.abs(u - channelU);

  // Tributario secundario norte -> centro
  const trib1U = 0.72 - 0.35 * v;
  const distTrib1 = v < 0.6 ? Math.abs(u - trib1U) : 1;

  // Tributario secundario oeste -> sur
  const trib2U = 0.16 + 0.48 * Math.max(0, v - 0.2);
  const distTrib2 = v > 0.25 ? Math.abs(u - trib2U) : 1;

  const ridge = Math.exp(-distMain * distMain * 34);
  const tribRidge = 0.65 * Math.exp(-distTrib1 * distTrib1 * 55) + 0.55 * Math.exp(-distTrib2 * distTrib2 * 55);
  const downstream = 0.35 + 0.65 * v;

  if (variable === 'flow_direction') {
    const dx = channelU - u + 0.12;
    const dy = 0.45 + 0.2 * Math.cos(u * Math.PI + phase);
    const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
    const normalizedAzimuth = ((angle + 360) % 360) / 360;
    return normalizedAzimuth;
  }

  if (variable === 'flow_accumulation') {
    const acc = Math.min(1, (ridge * 0.95 + tribRidge * 0.55) * downstream + 0.08 * v);
    return acc;
  }

  if (variable === 'slope') {
    const hill =
      0.22 +
      0.55 * Math.sin(u * Math.PI * 1.4 + phase) * Math.cos(v * Math.PI * 0.85) +
      0.38 * (1 - ridge);
    return Math.max(0.04, Math.min(1, hill * slopeFactor));
  }

  if (variable === 'runoff_concentration') {
    const conc = (ridge * 0.82 + tribRidge * 0.45 + 0.22 * v) * runoffIntensityFactor;
    return Math.max(0.05, Math.min(1, conc));
  }

  // runoff_level (tirante superficial: máximo en zona baja del colector)
  const depression = Math.exp(-((u - 0.72) ** 2 * 18 + (v - 0.8) ** 2 * 14));
  const level = (ridge * 0.65 * downstream + depression * 0.72 + tribRidge * 0.25) * runoffIntensityFactor;
  return Math.max(0.03, Math.min(1, level));
}

/**
 * Genera una imagen PNG (data URL) en memoria recortada al polígono real de la parcela.
 * Permite usar `type: 'image'` de MapLibre GL JS con BBox exactamente igual que en producción.
 */
function generateMockRasterPng(
  parcel: Parcel,
  bbox: BoundingBox,
  variable: ThematicVariable,
  runoffIntensityFactor: number,
  slopeFactor: number,
): { rasterUrl: string; rawMean: number; rawMin: number; rawMax: number } {
  const ring = parcel.geometry.coordinates[0];
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const phase = hashSeed(`${parcel.id}-${variable}`);
  const meta = THEMATIC_VARIABLES[variable];

  const width = 180;
  const height = 180;

  let sum = 0;
  let count = 0;
  let minVal = Infinity;
  let maxVal = -Infinity;

  // Fallback seguro si no hay Canvas 2D (p. ej. entornos headless/SSR)
  if (typeof document === 'undefined') {
    return {
      rasterUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      rawMean: 0.48,
      rawMin: 0.08,
      rawMax: 0.92,
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return {
      rasterUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      rawMean: 0.48,
      rawMin: 0.08,
      rawMax: 0.92,
    };
  }

  const imageData = ctx.createImageData(width, height);
  const data = imageData.data;

  for (let py = 0; py < height; py++) {
    const v = py / (height - 1); // 0 arriba (norte) -> 1 abajo (sur)
    const lat = maxLat - v * (maxLat - minLat);

    for (let px = 0; px < width; px++) {
      const u = px / (width - 1); // 0 izq (oeste) -> 1 der (este)
      const lng = minLng + u * (maxLng - minLng);

      const idx = (py * width + px) * 4;
      if (!pointInRing(lng, lat, ring)) {
        data[idx + 3] = 0;
        continue;
      }

      const val = evaluateFieldValue(u, v, variable, phase, runoffIntensityFactor, slopeFactor);
      sum += val;
      count += 1;
      if (val < minVal) minVal = val;
      if (val > maxVal) maxVal = val;

      const [r, g, b] = interpolateRamp(meta.colors, val);
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 225;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  return {
    rasterUrl: canvas.toDataURL('image/png'),
    rawMean: count > 0 ? sum / count : 0.45,
    rawMin: Number.isFinite(minVal) ? minVal : 0.05,
    rawMax: Number.isFinite(maxVal) ? maxVal : 0.95,
  };
}

function uvToLngLat(u: number, v: number, bbox: BoundingBox): [number, number] {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  return [
    Number((minLng + u * (maxLng - minLng)).toFixed(6)),
    Number((maxLat - v * (maxLat - minLat)).toFixed(6)),
  ];
}

function estimateLineLengthM(coords: [number, number][]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const [lng1, lat1] = coords[i - 1];
    const [lng2, lat2] = coords[i];
    const meanLatRad = (((lat1 + lat2) / 2) * Math.PI) / 180;
    const dx = (lng2 - lng1) * 111320 * Math.cos(meanLatRad);
    const dy = (lat2 - lat1) * 110540;
    total += Math.hypot(dx, dy);
  }
  return Math.round(total);
}

/**
 * Construye una red de drenaje GeoJSON (FeatureCollection<LineString>) dentro de la parcela activa
 * con atributos de acumulación, jerarquía principal/secundaria y caudal estimado.
 */
function buildFlowPathsGeoJson(
  parcel: Parcel,
  bbox: BoundingBox,
  simulation: SimulationRecord | null,
): FeatureCollection<LineString, FlowPathProperties> {
  const qp = simulation?.caudalPico_m3s ?? Math.max(0.25, parcel.areaHa * 0.025);
  const qScale = simulation ? Math.max(0.5, Math.min(2.2, simulation.laminaEscurrida_mm / 40)) : 1;
  const areaFactor = Math.max(0.7, parcel.areaHa / 20);

  const rawPaths: {
    id: string;
    nombre: string;
    esPrincipal: boolean;
    ordenStrahler: 1 | 2 | 3;
    direccion: string;
    baseAcc: number;
    qpShare: number;
    uvs: [number, number][];
  }[] = [
    {
      id: `${parcel.id}-ruta-01`,
      nombre: 'Cauce colector central (R-01)',
      esPrincipal: true,
      ordenStrahler: 3,
      direccion: 'SE',
      baseAcc: 1850,
      qpShare: 0.68,
      uvs: [
        [0.18, 0.16],
        [0.31, 0.3],
        [0.44, 0.47],
        [0.57, 0.62],
        [0.7, 0.76],
        [0.8, 0.87],
      ],
    },
    {
      id: `${parcel.id}-ruta-02`,
      nombre: 'Colector drenante noreste (R-02)',
      esPrincipal: true,
      ordenStrahler: 2,
      direccion: 'S–SO',
      baseAcc: 1120,
      qpShare: 0.34,
      uvs: [
        [0.74, 0.15],
        [0.65, 0.28],
        [0.57, 0.42],
        [0.51, 0.54],
        [0.57, 0.62],
      ],
    },
    {
      id: `${parcel.id}-ruta-03`,
      nombre: 'Dren derivador ladera oeste (R-03)',
      esPrincipal: true,
      ordenStrahler: 2,
      direccion: 'E–SE',
      baseAcc: 890,
      qpShare: 0.26,
      uvs: [
        [0.15, 0.42],
        [0.27, 0.52],
        [0.41, 0.61],
        [0.55, 0.69],
        [0.7, 0.76],
      ],
    },
    {
      id: `${parcel.id}-ruta-04`,
      nombre: 'Tributario cabecera norte (T-01)',
      esPrincipal: false,
      ordenStrahler: 1,
      direccion: 'S',
      baseAcc: 410,
      qpShare: 0.12,
      uvs: [
        [0.43, 0.14],
        [0.42, 0.27],
        [0.44, 0.47],
      ],
    },
    {
      id: `${parcel.id}-ruta-05`,
      nombre: 'Surco escorrentía este (T-02)',
      esPrincipal: false,
      ordenStrahler: 1,
      direccion: 'SO',
      baseAcc: 335,
      qpShare: 0.1,
      uvs: [
        [0.84, 0.42],
        [0.74, 0.53],
        [0.66, 0.65],
        [0.7, 0.76],
      ],
    },
    {
      id: `${parcel.id}-ruta-06`,
      nombre: 'Escurrimiento laminar suroeste (T-03)',
      esPrincipal: false,
      ordenStrahler: 1,
      direccion: 'E',
      baseAcc: 260,
      qpShare: 0.08,
      uvs: [
        [0.18, 0.73],
        [0.34, 0.77],
        [0.52, 0.8],
        [0.7, 0.76],
      ],
    },
    {
      id: `${parcel.id}-ruta-07`,
      nombre: 'Micro-cauce cabecera oeste (T-04)',
      esPrincipal: false,
      ordenStrahler: 1,
      direccion: 'SE',
      baseAcc: 215,
      qpShare: 0.06,
      uvs: [
        [0.16, 0.26],
        [0.24, 0.34],
        [0.31, 0.3],
      ],
    },
  ];

  const features: Feature<LineString, FlowPathProperties>[] = rawPaths.map((p) => {
    const coordinates = p.uvs.map(([u, v]) => uvToLngLat(u, v, bbox));
    const acumulacion = Math.round(p.baseAcc * areaFactor * qScale);
    const caudalEstimado_m3s = Number((qp * p.qpShare).toFixed(3));
    return {
      type: 'Feature',
      id: p.id,
      properties: {
        id: p.id,
        nombre: p.nombre,
        acumulacion,
        esPrincipal: p.esPrincipal,
        ordenStrahler: p.ordenStrahler,
        direccion: p.direccion,
        caudalEstimado_m3s,
        longitud_m: estimateLineLengthM(coordinates),
      },
      geometry: {
        type: 'LineString',
        coordinates,
      },
    };
  });

  return {
    type: 'FeatureCollection',
    features,
  };
}

function scaleStats(
  variable: ThematicVariable,
  rawMin: number,
  rawMean: number,
  rawMax: number,
  parcel: Parcel,
  simulation: SimulationRecord | null,
  flowPaths: FeatureCollection<LineString, FlowPathProperties>,
): ThematicLayerStats {
  const qMm = simulation?.laminaEscurrida_mm ?? 36;
  const rutasPrincipales = flowPaths.features.filter((f) => f.properties.esPrincipal).length;
  const rutasTotales = flowPaths.features.length;

  let multiplier = 100;
  if (variable === 'flow_direction') multiplier = 360;
  else if (variable === 'flow_accumulation') multiplier = Math.round(1800 * (parcel.areaHa / 20));
  else if (variable === 'slope') {
    multiplier = parcel.elevationMsl > 900 ? 24 : parcel.elevationMsl < 100 ? 6.5 : 13.5;
  } else if (variable === 'runoff_concentration') {
    multiplier = Math.max(25, qMm * 1.9);
  } else if (variable === 'runoff_level') {
    multiplier = Math.max(4, qMm * 0.28);
  }

  return {
    min: Number((rawMin * multiplier).toFixed(1)),
    mean: Number((rawMean * multiplier).toFixed(1)),
    max: Number((rawMax * multiplier).toFixed(1)),
    rutasPrincipales,
    rutasTotales,
  };
}

export function buildMockThematicLayers(
  parcel: Parcel,
  variable: ThematicVariable,
  simulation: SimulationRecord | null,
): ThematicLayerResponse {
  const meta = THEMATIC_VARIABLES[variable];
  const ring = parcel.geometry.coordinates[0];
  const bbox = computeBbox(ring);

  const runoffIntensityFactor = simulation
    ? Math.max(0.45, Math.min(1.45, simulation.laminaEscurrida_mm / 42))
    : 0.85;
  const slopeFactor = parcel.elevationMsl > 900 ? 1.15 : parcel.elevationMsl < 100 ? 0.55 : 0.85;

  const { rasterUrl, rawMin, rawMean, rawMax } = generateMockRasterPng(
    parcel,
    bbox,
    variable,
    runoffIntensityFactor,
    slopeFactor,
  );

  const flowPaths = buildFlowPathsGeoJson(parcel, bbox, simulation);

  const parcelPolygon: Feature<Polygon, { id: string; nombre: string; areaHa: number }> = {
    type: 'Feature',
    id: parcel.id,
    properties: {
      id: parcel.id,
      nombre: parcel.name,
      areaHa: parcel.areaHa,
    },
    geometry: parcel.geometry,
  };

  const stats = scaleStats(variable, rawMin, rawMean, rawMax, parcel, simulation, flowPaths);

  return {
    parcelaId: parcel.id,
    simulacionId: simulation?.id ?? 'sin-simulacion',
    variable,
    variableLabel: meta.label,
    unidad: meta.unit,
    descripcion: meta.description,
    bbox,
    rasterUrl,
    parcelPolygon,
    flowPaths,
    legend: meta.legend,
    stats,
    generatedAt: new Date().toISOString(),
    fuente: 'estimated',
  };
}

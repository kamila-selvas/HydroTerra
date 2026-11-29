import type { LegendItem } from '@/shared/components/ScientificLegend';
import type { TerrainSurfaceMode } from '@/features/terrain3d/types/terrain.types';

export interface RgbTuple {
  r: number; // 0..1
  g: number; // 0..1
  b: number; // 0..1
}

function hexToRgb(hex: string): RgbTuple {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateStops(stops: Array<{ t: number; hex: string }>, value: number): RgbTuple {
  const clamped = Math.max(0, Math.min(1, value));
  for (let i = 0; i < stops.length - 1; i++) {
    const start = stops[i];
    const end = stops[i + 1];
    if (clamped >= start.t && clamped <= end.t) {
      const span = end.t - start.t || 1;
      const localT = (clamped - start.t) / span;
      const c1 = hexToRgb(start.hex);
      const c2 = hexToRgb(end.hex);
      return {
        r: lerp(c1.r, c2.r, localT),
        g: lerp(c1.g, c2.g, localT),
        b: lerp(c1.b, c2.b, localT),
      };
    }
  }
  return hexToRgb(stops[stops.length - 1].hex);
}

/** Rampa hipsométrica científica (verde bosque → oliva → ocre → siena → cresta clara) */
const ELEVATION_STOPS = [
  { t: 0.0, hex: '#1E5631' },
  { t: 0.25, hex: '#4C8C4A' },
  { t: 0.5, hex: '#A4B865' },
  { t: 0.75, hex: '#C89B54' },
  { t: 1.0, hex: '#8F5A3C' },
];

/** Rampa de pendientes (llano → suave → moderada → fuerte → muy fuerte) */
const SLOPE_STOPS = [
  { t: 0.0, hex: '#D9F0D3' },
  { t: 0.2, hex: '#A6DBA0' },
  { t: 0.45, hex: '#F6D365' },
  { t: 0.72, hex: '#E07A3F' },
  { t: 1.0, hex: '#A62626' },
];

/** Rampa de acumulación de flujo superficial (suelo seco → escorrentía → cauce preferencial) */
const ACCUMULATION_STOPS = [
  { t: 0.0, hex: '#E6ECEF' },
  { t: 0.3, hex: '#BAE6FD' },
  { t: 0.6, hex: '#38BDF8' },
  { t: 0.82, hex: '#0369A1' },
  { t: 1.0, hex: '#0C4A6E' },
];

/** Colores categóricos de orientación de laderas (aspecto cardinal) */
const ASPECT_SECTOR_COLORS = [
  '#1D4ED8', // N
  '#0284C7', // NE
  '#0D9488', // E
  '#15803D', // SE
  '#CA8A04', // S
  '#EA580C', // SO
  '#B91C1C', // O
  '#6D28D9', // NO
];

export const SLOPE_CLASS_PALETTE = {
  flat: '#D9F0D3',
  gentle: '#A6DBA0',
  moderate: '#F6D365',
  steep: '#E07A3F',
  'very-steep': '#A62626',
} as const;

export function getElevationColor(normalizedElevation: number): RgbTuple {
  return interpolateStops(ELEVATION_STOPS, normalizedElevation);
}

export function getSlopeColor(slopePct: number): RgbTuple {
  const normalized = Math.min(1, Math.max(0, slopePct / 30));
  return interpolateStops(SLOPE_STOPS, normalized);
}

export function getAspectColor(aspectDeg: number): RgbTuple {
  const normalizedDeg = ((aspectDeg % 360) + 360) % 360;
  const idx = Math.floor(((normalizedDeg + 22.5) % 360) / 45);
  return hexToRgb(ASPECT_SECTOR_COLORS[idx] ?? ASPECT_SECTOR_COLORS[0]);
}

export function getAccumulationColor(accumNorm: number): RgbTuple {
  const boosted = Math.pow(Math.max(0, Math.min(1, accumNorm)), 0.72);
  return interpolateStops(ACCUMULATION_STOPS, boosted);
}

export function azimuthToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.floor(((normalized + 22.5) % 360) / 45)] ?? 'N';
}

export function getSurfaceLegendConfig(
  mode: TerrainSurfaceMode,
  minElevationM: number,
  maxElevationM: number,
): { title: string; unit: string; items: LegendItem[] } {
  const span = Math.max(1, maxElevationM - minElevationM);
  const q1 = minElevationM + span * 0.25;
  const q2 = minElevationM + span * 0.5;
  const q3 = minElevationM + span * 0.75;

  if (mode === 'elevation') {
    return {
      title: 'Elevación DEM',
      unit: 'm s.n.m.',
      items: [
        { label: 'Zona baja', range: `${minElevationM.toFixed(1)} – ${q1.toFixed(1)}`, color: '#1E5631' },
        { label: 'Baja-media', range: `${q1.toFixed(1)} – ${q2.toFixed(1)}`, color: '#4C8C4A' },
        { label: 'Media', range: `${q2.toFixed(1)} – ${q3.toFixed(1)}`, color: '#A4B865' },
        { label: 'Alta', range: `${q3.toFixed(1)} – ${maxElevationM.toFixed(1)}`, color: '#C89B54' },
        { label: 'Cresta / cima', range: `≥ ${maxElevationM.toFixed(1)}`, color: '#8F5A3C' },
      ],
    };
  }

  if (mode === 'slope') {
    return {
      title: 'Pendiente del terreno',
      unit: '% (°)',
      items: [
        { label: 'Llano', range: '0 – 3 % (0–1.7°)', color: SLOPE_CLASS_PALETTE.flat },
        { label: 'Suave', range: '3 – 8 % (1.7–4.6°)', color: SLOPE_CLASS_PALETTE.gentle },
        { label: 'Moderada', range: '8 – 15 % (4.6–8.5°)', color: SLOPE_CLASS_PALETTE.moderate },
        {
          label: 'Fuerte',
          range: '15 – 25 % (8.5–14°)',
          color: SLOPE_CLASS_PALETTE.steep,
          pattern: 'diagonal',
        },
        {
          label: 'Muy fuerte',
          range: '> 25 % (>14°)',
          color: SLOPE_CLASS_PALETTE['very-steep'],
          pattern: 'cross',
        },
      ],
    };
  }

  if (mode === 'aspect') {
    return {
      title: 'Orientación (aspecto)',
      unit: 'azimut °',
      items: [
        { label: 'Norte / Noreste', range: '337.5° – 67.5°', color: '#1D4ED8' },
        { label: 'Este / Sureste', range: '67.5° – 157.5°', color: '#0D9488' },
        { label: 'Sur / Suroeste', range: '157.5° – 247.5°', color: '#CA8A04' },
        { label: 'Oeste / Noroeste', range: '247.5° – 337.5°', color: '#B91C1C' },
      ],
    };
  }

  return {
    title: 'Acumulación de flujo',
    unit: 'índice rel.',
    items: [
      { label: 'Ladera dispersa', range: '0.00 – 0.25', color: '#E6ECEF' },
      { label: 'Escorrentía laminar', range: '0.25 – 0.50', color: '#BAE6FD' },
      { label: 'Flujo concentrado', range: '0.50 – 0.75', color: '#38BDF8', pattern: 'diagonal' },
      { label: 'Cauce preferencial', range: '0.75 – 1.00', color: '#0369A1', pattern: 'cross' },
    ],
  };
}

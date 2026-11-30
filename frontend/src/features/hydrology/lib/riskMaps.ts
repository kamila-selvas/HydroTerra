// ─── Utilidades de clasificación y generación mock de mapas de riesgo (RF-08) ──
import type { Feature, FeatureCollection, Point, Polygon } from 'geojson';
import type { LegendItem } from '@/shared/components/ScientificLegend';
import type { Parcel } from '@/shared/types/domain.types';
import type {
  BoundingBox,
  NeighborAffectedParcel,
  OverflowPoint,
  RiskLevelKey,
  RiskLevelStat,
  RiskMapResponse,
  RiskThresholds,
  RiskType,
  RiskZoneProperties,
  SimulationRecord,
} from '../types';

export interface RiskLevelMeta {
  key: RiskLevelKey;
  label: string;
  color: string;
  pattern: 'solid' | 'diagonal' | 'cross';
}

export const RISK_LEVELS: readonly RiskLevelMeta[] = [
  { key: 'muy_bajo', label: 'Muy bajo', color: '#22C55E', pattern: 'solid' },
  { key: 'bajo', label: 'Bajo', color: '#84CC16', pattern: 'solid' },
  { key: 'moderado', label: 'Moderado', color: '#EAB308', pattern: 'solid' },
  { key: 'alto', label: 'Alto', color: '#F97316', pattern: 'diagonal' },
  { key: 'muy_alto', label: 'Muy alto', color: '#DC2626', pattern: 'cross' },
] as const;

export const RISK_LEVEL_MAP: Record<RiskLevelKey, RiskLevelMeta> = {
  muy_bajo: RISK_LEVELS[0],
  bajo: RISK_LEVELS[1],
  moderado: RISK_LEVELS[2],
  alto: RISK_LEVELS[3],
  muy_alto: RISK_LEVELS[4],
};

export const RISK_TYPE_META: Record<
  RiskType,
  {
    tipo: RiskType;
    titulo: string;
    tabLabel: string;
    unidad: string;
    metricName: string;
    descripcion: string;
    defaultThresholds: RiskThresholds;
  }
> = {
  flood: {
    tipo: 'flood',
    titulo: 'Susceptibilidad a inundación y encharcamiento',
    tabLabel: 'Inundación',
    unidad: 'cm',
    metricName: 'Tirante superficial estimado',
    descripcion:
      'Zonificación de tirante máximo esperado por acumulación de escurrimiento en bajíos, depresiones y salida de drenaje.',
    defaultThresholds: {
      bajoMin: 2,
      moderadoMin: 6,
      altoMin: 12,
      muyAltoMin: 20,
    },
  },
  erosion: {
    tipo: 'erosion',
    titulo: 'Susceptibilidad a erosión hídrica superficial',
    tabLabel: 'Erosión hídrica',
    unidad: 't/ha·año',
    metricName: 'Pérdida potencial de suelo',
    descripcion:
      'Estimación de susceptibilidad a erosión laminar y en surcos según pendiente, intensidad de lluvia, textura del suelo y cobertura vegetal.',
    defaultThresholds: {
      bajoMin: 5,
      moderadoMin: 12,
      altoMin: 25,
      muyAltoMin: 45,
    },
  },
};

export function classifyRiskValue(valor: number, thresholds: RiskThresholds): RiskLevelKey {
  if (valor >= thresholds.muyAltoMin) return 'muy_alto';
  if (valor >= thresholds.altoMin) return 'alto';
  if (valor >= thresholds.moderadoMin) return 'moderado';
  if (valor >= thresholds.bajoMin) return 'bajo';
  return 'muy_bajo';
}

export function formatRiskRange(
  level: RiskLevelKey,
  thresholds: RiskThresholds,
  unidad: string,
): string {
  const f = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  switch (level) {
    case 'muy_bajo':
      return `< ${f(thresholds.bajoMin)} ${unidad}`;
    case 'bajo':
      return `${f(thresholds.bajoMin)} – ${f(thresholds.moderadoMin)} ${unidad}`;
    case 'moderado':
      return `${f(thresholds.moderadoMin)} – ${f(thresholds.altoMin)} ${unidad}`;
    case 'alto':
      return `${f(thresholds.altoMin)} – ${f(thresholds.muyAltoMin)} ${unidad}`;
    case 'muy_alto':
      return `≥ ${f(thresholds.muyAltoMin)} ${unidad}`;
  }
}

export function buildRiskLegend(thresholds: RiskThresholds, unidad: string): LegendItem[] {
  return RISK_LEVELS.map((lvl) => ({
    label: lvl.label,
    range: formatRiskRange(lvl.key, thresholds, unidad),
    color: lvl.color,
    pattern: lvl.pattern,
  }));
}

/**
 * Reclasifica en vivo todas las celdas GeoJSON con nuevos umbrales editables.
 */
export function reclassifyRiskZones(
  zones: FeatureCollection<Polygon, RiskZoneProperties>,
  thresholds: RiskThresholds,
): FeatureCollection<Polygon, RiskZoneProperties> {
  return {
    type: 'FeatureCollection',
    features: zones.features.map((feat) => {
      const nivel = classifyRiskValue(feat.properties.valor, thresholds);
      const meta = RISK_LEVEL_MAP[nivel];
      return {
        ...feat,
        properties: {
          ...feat.properties,
          nivel,
          color: meta.color,
          etiquetaNivel: meta.label,
        },
      };
    }),
  };
}

/**
 * Calcula estadísticas de superficie afectada (ha y %) por nivel de riesgo.
 */
export function computeRiskStats(
  zones: FeatureCollection<Polygon, RiskZoneProperties>,
  thresholds: RiskThresholds,
  unidad: string,
  totalAreaHa: number,
): RiskLevelStat[] {
  const acc: Record<RiskLevelKey, number> = {
    muy_bajo: 0,
    bajo: 0,
    moderado: 0,
    alto: 0,
    muy_alto: 0,
  };

  for (const feat of zones.features) {
    acc[feat.properties.nivel] += feat.properties.areaHa;
  }

  const safeTotal = totalAreaHa > 0 ? totalAreaHa : 1;

  return RISK_LEVELS.map((lvl) => {
    const areaHa = Number(acc[lvl.key].toFixed(2));
    const porcentaje = Number(((areaHa / safeTotal) * 100).toFixed(1));
    return {
      nivel: lvl.key,
      label: lvl.label,
      color: lvl.color,
      rango: formatRiskRange(lvl.key, thresholds, unidad),
      areaHa,
      porcentaje,
    };
  });
}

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

function uvToLngLat(u: number, v: number, bbox: BoundingBox): [number, number] {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  return [
    Number((minLng + u * (maxLng - minLng)).toFixed(6)),
    Number((maxLat - v * (maxLat - minLat)).toFixed(6)),
  ];
}

function sectorNameFromUv(u: number, v: number): string {
  if (v < 0.33) return u < 0.5 ? 'Cabecera Noroeste' : 'Cabecera Noreste';
  if (v < 0.66) return u < 0.5 ? 'Ladera Oeste' : 'Ladera Este';
  return u < 0.5 ? 'Bajío Suroeste' : 'Salida / Bajío Sureste';
}

function evaluateRiskMetric(
  u: number,
  v: number,
  tipo: RiskType,
  parcel: Parcel,
  simulation: SimulationRecord | null,
): number {
  const qMm = simulation?.laminaEscurrida_mm ?? 42;
  const rainFactor = Math.max(0.55, Math.min(1.65, qMm / 40));

  const channelU = 0.22 + 0.58 * v;
  const distChannel = Math.abs(u - channelU);
  const channelCore = Math.exp(-distChannel * distChannel * 24);

  if (tipo === 'flood') {
    // Mayor tirante en bajío sureste y eje de drenaje central
    const depression1 = Math.exp(-((u - 0.72) ** 2 * 14 + (v - 0.8) ** 2 * 12));
    const depression2 = Math.exp(-((u - 0.44) ** 2 * 22 + (v - 0.54) ** 2 * 20));
    const flatBonus = parcel.elevationMsl < 120 ? 1.25 : parcel.elevationMsl > 900 ? 0.85 : 1.05;
    const rawCm =
      (1.2 + channelCore * 11.5 * (0.35 + 0.65 * v) + depression1 * 17.5 + depression2 * 7.5) *
      rainFactor *
      flatBonus;
    return Number(Math.max(0.4, rawCm).toFixed(1));
  }

  // Erosión hídrica (t/ha·año): mayor en cabeceras/laderas con pendiente fuerte y menor cobertura
  const coverFactor = Math.max(0.55, Math.min(1.45, (120 - parcel.agronomy.vegetativeCoverPercent) / 55));
  const slopeBonus = parcel.elevationMsl > 800 ? 1.35 : parcel.elevationMsl < 100 ? 0.68 : 1.0;
  const hillside = Math.exp(-((u - 0.28) ** 2 * 11 + (v - 0.26) ** 2 * 11));
  const rillErosion = channelCore * (1 - 0.35 * v) * 28;
  const rawLoss =
    (2.4 + hillside * 32 + rillErosion + (1 - v) * 10.5) *
    rainFactor *
    coverFactor *
    slopeBonus;
  return Number(Math.max(0.8, rawLoss).toFixed(1));
}

function buildNeighborParcels(
  parcel: Parcel,
  bbox: BoundingBox,
  tipo: RiskType,
  simulation: SimulationRecord | null,
): NeighborAffectedParcel[] {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const dLng = maxLng - minLng;
  const dLat = maxLat - minLat;
  const qScale = simulation ? Math.max(0.6, Math.min(1.5, simulation.laminaEscurrida_mm / 42)) : 1;

  const makeRect = (
    u0: number,
    v0: number,
    u1: number,
    v1: number,
  ): { geometry: Polygon; centro: [number, number] } => {
    const p1: [number, number] = [Number((minLng + u0 * dLng).toFixed(6)), Number((maxLat - v0 * dLat).toFixed(6))];
    const p2: [number, number] = [Number((minLng + u1 * dLng).toFixed(6)), Number((maxLat - v0 * dLat).toFixed(6))];
    const p3: [number, number] = [Number((minLng + u1 * dLng).toFixed(6)), Number((maxLat - v1 * dLat).toFixed(6))];
    const p4: [number, number] = [Number((minLng + u0 * dLng).toFixed(6)), Number((maxLat - v1 * dLat).toFixed(6))];
    return {
      geometry: {
        type: 'Polygon',
        coordinates: [[p1, p2, p3, p4, p1]],
      },
      centro: [Number(((p1[0] + p2[0]) / 2).toFixed(6)), Number(((p1[1] + p3[1]) / 2).toFixed(6))],
    };
  };

  const se = makeRect(0.62, 1.03, 1.24, 1.38);
  const east = makeRect(1.03, 0.38, 1.35, 0.96);
  const south = makeRect(0.05, 1.03, 0.56, 1.34);

  return [
    {
      id: `${parcel.id}-col-se`,
      nombre: `Predio colindante El Bajío (${parcel.municipality})`,
      orientacion: 'Sureste (aguas abajo)',
      superficieAfectada_ha: Number((parcel.areaHa * 0.24 * qScale).toFixed(2)),
      nivelRiesgo: qScale > 1.15 ? 'muy_alto' : 'alto',
      observacion:
        tipo === 'flood'
          ? 'Recibe la descarga directa del cauce colector principal (R-01) al rebasar el borde sureste.'
          : 'Acumulación potencial de sedimentos finos arrastrados desde la ladera central.',
      ...se,
    },
    {
      id: `${parcel.id}-col-e`,
      nombre: `Lote vecino San José (${parcel.municipality})`,
      orientacion: 'Este',
      superficieAfectada_ha: Number((parcel.areaHa * 0.14 * qScale).toFixed(2)),
      nivelRiesgo: qScale > 1.2 ? 'alto' : 'moderado',
      observacion:
        tipo === 'flood'
          ? 'Escurrimiento lateral en surcos tras eventos de intensidad superior a 25 mm/h.'
          : 'Arrastre moderado en franja colindante con menor cobertura vegetal.',
      ...east,
    },
    {
      id: `${parcel.id}-col-s`,
      nombre: `Parcela ejidal La Lomita (${parcel.municipality})`,
      orientacion: 'Sur',
      superficieAfectada_ha: Number((parcel.areaHa * 0.09 * qScale).toFixed(2)),
      nivelRiesgo: 'bajo',
      observacion:
        tipo === 'flood'
          ? 'Encharcamiento puntual en camino saca-cosechas durante picos de tormenta.'
          : 'Pérdida laminar leve contenida parcialmente por barrera viva perimetral.',
      ...south,
    },
  ];
}

function buildOverflowPoints(
  parcel: Parcel,
  bbox: BoundingBox,
  tipo: RiskType,
  simulation: SimulationRecord | null,
): OverflowPoint[] {
  const qp = simulation?.caudalPico_m3s ?? 0.65;
  const qMm = simulation?.laminaEscurrida_mm ?? 42;
  const scale = Math.max(0.6, Math.min(1.6, qMm / 40));

  return [
    {
      id: `${parcel.id}-ovf-01`,
      nombre: 'Salida del colector central (PD-01)',
      ubicacion: 'Borde sureste · descarga principal',
      coordenadas: uvToLngLat(0.76, 0.84, bbox),
      valorEstimado: Number(((tipo === 'flood' ? 23.5 : 46.0) * scale).toFixed(1)),
      caudalDesborde_m3s: Number((qp * 0.64).toFixed(3)),
      severidad: 'muy_alto',
      descripcion:
        tipo === 'flood'
          ? 'Rebase estimado de la sección del dren hacia el predio aguas abajo en el pico del hidrograma.'
          : 'Incisión activa en surco principal con riesgo de formación de cárcava.',
    },
    {
      id: `${parcel.id}-ovf-02`,
      nombre: 'Confluencia de drenes R-01 / R-02 (PD-02)',
      ubicacion: 'Sector centro-este',
      coordenadas: uvToLngLat(0.57, 0.61, bbox),
      valorEstimado: Number(((tipo === 'flood' ? 15.8 : 31.5) * scale).toFixed(1)),
      caudalDesborde_m3s: Number((qp * 0.38).toFixed(3)),
      severidad: 'alto',
      descripcion:
        tipo === 'flood'
          ? 'Convergencia de dos cauces tributarios con acumulación rápida de lámina.'
          : 'Alta velocidad de flujo superficial por cambio brusco de pendiente.',
    },
    {
      id: `${parcel.id}-ovf-03`,
      nombre: 'Depresión lateral oeste (PD-03)',
      ubicacion: 'Ladera oeste · micro-bajío',
      coordenadas: uvToLngLat(0.32, 0.56, bbox),
      valorEstimado: Number(((tipo === 'flood' ? 9.6 : 19.2) * scale).toFixed(1)),
      caudalDesborde_m3s: Number((qp * 0.19).toFixed(3)),
      severidad: 'moderado',
      descripcion:
        tipo === 'flood'
          ? 'Encharcamiento temporal con drenaje lento en suelo de baja permeabilidad.'
          : 'Erosión laminar concentrada en surcos de cultivo a favor de la pendiente.',
    },
  ];
}

/**
 * Construye el mapa de riesgo mock (inundación o erosión) listo para sustituirse
 * por GET /api/v1/simulations/{id}/risk.
 */
export function buildMockRiskMap(
  parcel: Parcel,
  tipo: RiskType,
  simulation: SimulationRecord | null,
): RiskMapResponse {
  const meta = RISK_TYPE_META[tipo];
  const ring = parcel.geometry.coordinates[0];
  const bbox = computeBbox(ring);
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const cols = 12;
  const rows = 12;
  const dLng = (maxLng - minLng) / cols;
  const dLat = (maxLat - minLat) / rows;

  const rawCells: {
    id: string;
    valor: number;
    sector: string;
    coords: [number, number][];
  }[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const uCenter = (c + 0.5) / cols;
      const vCenter = (r + 0.5) / rows;
      const lngCenter = minLng + (c + 0.5) * dLng;
      const latCenter = maxLat - (r + 0.5) * dLat;

      if (!pointInRing(lngCenter, latCenter, ring)) continue;

      const x0 = Number((minLng + c * dLng).toFixed(6));
      const x1 = Number((minLng + (c + 1) * dLng).toFixed(6));
      const y0 = Number((maxLat - r * dLat).toFixed(6));
      const y1 = Number((maxLat - (r + 1) * dLat).toFixed(6));

      rawCells.push({
        id: `${parcel.id}-${tipo}-c${r}-${c}`,
        valor: evaluateRiskMetric(uCenter, vCenter, tipo, parcel, simulation),
        sector: sectorNameFromUv(uCenter, vCenter),
        coords: [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
          [x0, y0],
        ],
      });
    }
  }

  const areaPerCell = rawCells.length > 0 ? parcel.areaHa / rawCells.length : 0;

  const riskZones: FeatureCollection<Polygon, RiskZoneProperties> = {
    type: 'FeatureCollection',
    features: rawCells.map((cell) => {
      const nivel = classifyRiskValue(cell.valor, meta.defaultThresholds);
      const levelMeta = RISK_LEVEL_MAP[nivel];
      return {
        type: 'Feature',
        id: cell.id,
        properties: {
          id: cell.id,
          valor: cell.valor,
          areaHa: areaPerCell,
          nivel,
          color: levelMeta.color,
          etiquetaNivel: levelMeta.label,
          sector: cell.sector,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [cell.coords],
        },
      };
    }),
  };

  const overflowPoints = buildOverflowPoints(parcel, bbox, tipo, simulation);
  const overflowPointsGeoJson: FeatureCollection<Point, OverflowPoint> = {
    type: 'FeatureCollection',
    features: overflowPoints.map((pt) => ({
      type: 'Feature',
      id: pt.id,
      properties: pt,
      geometry: {
        type: 'Point',
        coordinates: pt.coordenadas,
      },
    })),
  };

  const neighborParcels = buildNeighborParcels(parcel, bbox, tipo, simulation);
  const neighborParcelsGeoJson: FeatureCollection<
    Polygon,
    {
      id: string;
      nombre: string;
      orientacion: string;
      superficieAfectada_ha: number;
      nivelRiesgo: RiskLevelKey;
    }
  > = {
    type: 'FeatureCollection',
    features: neighborParcels.map((np) => ({
      type: 'Feature',
      id: np.id,
      properties: {
        id: np.id,
        nombre: np.nombre,
        orientacion: np.orientacion,
        superficieAfectada_ha: np.superficieAfectada_ha,
        nivelRiesgo: np.nivelRiesgo,
      },
      geometry: np.geometry,
    })),
  };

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

  return {
    parcelaId: parcel.id,
    parcelaNombre: parcel.name,
    areaTotal_ha: parcel.areaHa,
    simulacionId: simulation?.id ?? 'sin-simulacion',
    tipo,
    titulo: meta.titulo,
    unidad: meta.unidad,
    descripcion: meta.descripcion,
    bbox,
    defaultThresholds: meta.defaultThresholds,
    parcelPolygon,
    riskZones,
    overflowPoints,
    overflowPointsGeoJson,
    neighborParcels,
    neighborParcelsGeoJson,
    generatedAt: new Date().toISOString(),
    fuente: 'estimated',
  };
}

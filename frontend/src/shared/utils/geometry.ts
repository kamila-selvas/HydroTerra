import turfArea from '@turf/area';
import turfKinks from '@turf/kinks';
import { polygon as turfPolygon } from '@turf/helpers';
import type { GeoPolygon } from '@/shared/types/domain.types';

export interface CoordinateValidationResult {
  valid: boolean;
  error?: string;
}

export interface PolygonValidationResult {
  status: 'empty' | 'incomplete' | 'invalid' | 'valid';
  valid: boolean;
  vertexCount: number;
  areaHa: number;
  areaM2: number;
  hasSelfIntersection: boolean;
  message: string;
}

/** Valida coordenadas en grados decimales WGS84 (EPSG:4326) */
export function validateCoordinatePair(lat: number, lng: number): CoordinateValidationResult {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { valid: false, error: 'Latitud y longitud deben ser números válidos.' };
  }
  if (lat < -90 || lat > 90) {
    return { valid: false, error: 'La latitud debe encontrarse entre -90° y 90°.' };
  }
  if (lng < -180 || lng > 180) {
    return { valid: false, error: 'La longitud debe encontrarse entre -180° y 180°.' };
  }
  return { valid: true };
}

/** Cierra un anillo de coordenadas [lng, lat] si el último vértice no coincide con el primero */
export function closeRing(vertices: [number, number][]): [number, number][] {
  if (vertices.length === 0) return [];
  const first = vertices[0];
  const last = vertices[vertices.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) {
    return vertices;
  }
  return [...vertices, [first[0], first[1]]];
}

/** Quita el vértice de cierre duplicado para conteo y edición */
export function openRing(ring: [number, number][]): [number, number][] {
  if (ring.length < 2) return ring;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) {
    return ring.slice(0, -1);
  }
  return ring;
}

/**
 * Calcula una aproximación preliminar de superficie sobre modelo esférico con @turf/area.
 * La superficie oficial canónica sobre elipsoide WGS84 corresponderá a PostGIS ST_Area.
 */
export function calculatePreliminaryArea(vertices: [number, number][]): {
  areaM2: number;
  areaHa: number;
} {
  const unique = openRing(vertices);
  if (unique.length < 3) {
    return { areaM2: 0, areaHa: 0 };
  }
  const closed = closeRing(unique);
  const poly = turfPolygon([closed]);
  const areaM2 = Math.round(turfArea(poly));
  const areaHa = Number((areaM2 / 10000).toFixed(2));
  return { areaM2, areaHa };
}

/** Valida topología, rangos WGS84, área mínima y detección de autointersecciones */
export function validatePolygonVertices(vertices: [number, number][]): PolygonValidationResult {
  const unique = openRing(vertices);
  const count = unique.length;

  if (count === 0) {
    return {
      status: 'empty',
      valid: false,
      vertexCount: 0,
      areaHa: 0,
      areaM2: 0,
      hasSelfIntersection: false,
      message: 'Sin geometría: dibuja en el mapa o ingresa al menos 3 vértices para delimitar el polígono.',
    };
  }

  for (let i = 0; i < count; i++) {
    const [lng, lat] = unique[i];
    const check = validateCoordinatePair(lat, lng);
    if (!check.valid) {
      return {
        status: 'invalid',
        valid: false,
        vertexCount: count,
        areaHa: 0,
        areaM2: 0,
        hasSelfIntersection: false,
        message: `Vértice ${i + 1}: ${check.error}`,
      };
    }
  }

  if (count < 3) {
    return {
      status: 'incomplete',
      valid: false,
      vertexCount: count,
      areaHa: 0,
      areaM2: 0,
      hasSelfIntersection: false,
      message: `Geometría incompleta (${count}/3 vértices mínimos). Agrega ${3 - count} vértice(s) más.`,
    };
  }

  const closed = closeRing(unique);
  const poly = turfPolygon([closed]);
  const kinks = turfKinks(poly);
  const hasSelfIntersection = kinks.features.length > 0;
  const { areaM2, areaHa } = calculatePreliminaryArea(unique);

  if (hasSelfIntersection) {
    return {
      status: 'invalid',
      valid: false,
      vertexCount: count,
      areaHa,
      areaM2,
      hasSelfIntersection: true,
      message: 'Autointersección detectada: dos aristas del polígono se cruzan. Ajusta o deshaz vértices.',
    };
  }

  if (areaM2 < 100) {
    return {
      status: 'invalid',
      valid: false,
      vertexCount: count,
      areaHa,
      areaM2,
      hasSelfIntersection: false,
      message: 'Superficie insuficiente (< 100 m²) o vértices colineales.',
    };
  }

  return {
    status: 'valid',
    valid: true,
    vertexCount: count,
    areaHa,
    areaM2,
    hasSelfIntersection: false,
    message: `Geometría preliminar válida (${count} vértices, ${areaHa} ha aproximadas sobre esfera).`,
  };
}

export function buildGeoPolygon(vertices: [number, number][]): GeoPolygon {
  return {
    type: 'Polygon',
    coordinates: [closeRing(openRing(vertices))],
  };
}

export function computePolygonCenter(vertices: [number, number][]): [number, number] {
  const unique = openRing(vertices);
  if (unique.length === 0) return [-93.2265, 16.2082];
  const sum = unique.reduce(
    (acc, [lng, lat]) => [acc[0] + lng, acc[1] + lat],
    [0, 0],
  );
  return [
    Number((sum[0] / unique.length).toFixed(6)),
    Number((sum[1] / unique.length).toFixed(6)),
  ];
}

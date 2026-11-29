import { describe, expect, it } from 'vitest';
import {
  calculatePreliminaryArea,
  validateCoordinatePair,
  validatePolygonVertices,
} from '@/shared/utils/geometry';

describe('Validación de coordenadas y geometrías (RF-01.1, RF-01.7, RF-01.8)', () => {
  it('valida coordenadas WGS84 dentro y fuera de rango', () => {
    expect(validateCoordinatePair(16.2082, -93.2265).valid).toBe(true);
    expect(validateCoordinatePair(95, -93.2265).valid).toBe(false);
    expect(validateCoordinatePair(16.2, -190).valid).toBe(false);
    expect(validateCoordinatePair(Number.NaN, -93).valid).toBe(false);
  });

  it('rechaza geometría vacía e incompleta (< 3 vértices)', () => {
    const empty = validatePolygonVertices([]);
    expect(empty.status).toBe('empty');
    expect(empty.valid).toBe(false);

    const two = validatePolygonVertices([
      [-93.2292, 16.2104],
      [-93.2241, 16.2108],
    ]);
    expect(two.status).toBe('incomplete');
    expect(two.valid).toBe(false);
  });

  it('detecta autointersecciones (polígono en forma de moño)', () => {
    const bowtie: [number, number][] = [
      [-93.2292, 16.2104],
      [-93.2237, 16.2063],
      [-93.2241, 16.2108],
      [-93.2289, 16.2059],
    ];
    const result = validatePolygonVertices(bowtie);
    expect(result.valid).toBe(false);
    expect(result.hasSelfIntersection).toBe(true);
  });

  it('valida un polígono agrícola válido en Chiapas y calcula superficie preliminar en ha', () => {
    const ruralParcel: [number, number][] = [
      [-93.2292, 16.2104],
      [-93.2241, 16.2108],
      [-93.2237, 16.2063],
      [-93.2289, 16.2059],
    ];
    const result = validatePolygonVertices(ruralParcel);
    expect(result.status).toBe('valid');
    expect(result.valid).toBe(true);
    expect(result.areaHa).toBeGreaterThan(20);
    expect(result.areaHa).toBeLessThan(35);

    const area = calculatePreliminaryArea(ruralParcel);
    expect(area.areaHa).toBe(result.areaHa);
  });
});

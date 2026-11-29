import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  buildGeoPolygon,
  computePolygonCenter,
  validateCoordinatePair,
  validatePolygonVertices,
} from '@/shared/utils/geometry';
import type { GeoPolygon } from '@/shared/types/domain.types';

export interface ImportedVertexRow {
  rowNumber: number;
  lat: number | null;
  lng: number | null;
  elevationMsl: number | null;
  error?: string;
}

export interface ParsedImportResult {
  fileName: string;
  format: 'csv' | 'xlsx' | 'geojson';
  suggestedName: string;
  rows: ImportedVertexRow[];
  errors: string[];
  geometry: GeoPolygon | null;
  center: [number, number] | null;
  areaHa: number;
  areaM2: number;
  averageElevationMsl: number;
  valid: boolean;
}

function normalizeHeader(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function findColumnValue(record: Record<string, unknown>, aliases: string[]): unknown {
  for (const [key, val] of Object.entries(record)) {
    if (aliases.includes(normalizeHeader(key))) {
      return val;
    }
  }
  return undefined;
}

function parseTabularRecords(
  records: Record<string, unknown>[],
  fileName: string,
  format: 'csv' | 'xlsx',
): ParsedImportResult {
  const errors: string[] = [];
  const rows: ImportedVertexRow[] = [];
  const validVertices: [number, number][] = [];
  const elevations: number[] = [];

  if (records.length === 0) {
    return {
      fileName,
      format,
      suggestedName: fileName.replace(/\.[^.]+$/, ''),
      rows: [],
      errors: ['El archivo no contiene filas de datos.'],
      geometry: null,
      center: null,
      areaHa: 0,
      areaM2: 0,
      averageElevationMsl: 0,
      valid: false,
    };
  }

  records.forEach((rec, index) => {
    const rowNumber = index + 2; // Considerando fila 1 como encabezado
    const rawLat = findColumnValue(rec, ['lat', 'latitud', 'latitude', 'y']);
    const rawLng = findColumnValue(rec, ['lng', 'lon', 'longitud', 'longitude', 'x']);
    const rawElev = findColumnValue(rec, ['elev', 'elevacion', 'elevation', 'msnm', 'z', 'altitud']);

    const lat = rawLat !== undefined && rawLat !== '' ? Number(rawLat) : null;
    const lng = rawLng !== undefined && rawLng !== '' ? Number(rawLng) : null;
    const elev = rawElev !== undefined && rawElev !== '' ? Number(rawElev) : null;

    if (lat === null || lng === null) {
      const msg = `Fila ${rowNumber}: faltan columnas de latitud o longitud.`;
      errors.push(msg);
      rows.push({ rowNumber, lat, lng, elevationMsl: elev, error: msg });
      return;
    }

    const coordCheck = validateCoordinatePair(lat, lng);
    if (!coordCheck.valid) {
      const msg = `Fila ${rowNumber}: ${coordCheck.error}`;
      errors.push(msg);
      rows.push({ rowNumber, lat, lng, elevationMsl: elev, error: msg });
      return;
    }

    if (elev !== null && !Number.isFinite(elev)) {
      const msg = `Fila ${rowNumber}: la elevación debe ser un valor numérico.`;
      errors.push(msg);
      rows.push({ rowNumber, lat, lng, elevationMsl: null, error: msg });
      return;
    }

    if (elev !== null) elevations.push(elev);
    validVertices.push([lng, lat]);
    rows.push({ rowNumber, lat, lng, elevationMsl: elev });
  });

  const polyCheck = validatePolygonVertices(validVertices);
  if (!polyCheck.valid) {
    errors.push(`Validación geométrica: ${polyCheck.message}`);
  }

  const avgElev =
    elevations.length > 0
      ? Math.round(elevations.reduce((a, b) => a + b, 0) / elevations.length)
      : 0;

  return {
    fileName,
    format,
    suggestedName: fileName.replace(/\.[^.]+$/, ''),
    rows,
    errors,
    geometry: polyCheck.valid ? buildGeoPolygon(validVertices) : null,
    center: polyCheck.valid ? computePolygonCenter(validVertices) : null,
    areaHa: polyCheck.areaHa,
    areaM2: polyCheck.areaM2,
    averageElevationMsl: avgElev,
    valid: errors.length === 0 && polyCheck.valid,
  };
}

function parseGeoJsonText(text: string, fileName: string): ParsedImportResult {
  const errors: string[] = [];
  const rows: ImportedVertexRow[] = [];

  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    let featureProps: Record<string, unknown> = {};
    let geometryObj: Record<string, unknown> | null = null;

    if (parsed.type === 'FeatureCollection' && Array.isArray(parsed.features) && parsed.features.length > 0) {
      const firstFeature = parsed.features[0] as Record<string, unknown>;
      featureProps = (firstFeature.properties as Record<string, unknown>) ?? {};
      geometryObj = (firstFeature.geometry as Record<string, unknown>) ?? null;
    } else if (parsed.type === 'Feature') {
      featureProps = (parsed.properties as Record<string, unknown>) ?? {};
      geometryObj = (parsed.geometry as Record<string, unknown>) ?? null;
    } else if (parsed.type === 'Polygon') {
      geometryObj = parsed;
    }

    if (!geometryObj || geometryObj.type !== 'Polygon' || !Array.isArray(geometryObj.coordinates)) {
      return {
        fileName,
        format: 'geojson',
        suggestedName: fileName.replace(/\.[^.]+$/, ''),
        rows: [],
        errors: ['El archivo GeoJSON debe contener una geometría de tipo Polygon válida.'],
        geometry: null,
        center: null,
        areaHa: 0,
        areaM2: 0,
        averageElevationMsl: 0,
        valid: false,
      };
    }

    const outerRing = (geometryObj.coordinates as unknown[][])[0];
    if (!Array.isArray(outerRing)) {
      return {
        fileName,
        format: 'geojson',
        suggestedName: fileName.replace(/\.[^.]+$/, ''),
        rows: [],
        errors: ['El anillo exterior del polígono GeoJSON está vacío o mal formado.'],
        geometry: null,
        center: null,
        areaHa: 0,
        areaM2: 0,
        averageElevationMsl: 0,
        valid: false,
      };
    }

    const vertices: [number, number][] = [];
    const elevations: number[] = [];

    outerRing.forEach((coord, idx) => {
      if (!Array.isArray(coord) || coord.length < 2) {
        const msg = `Vértice ${idx + 1}: coordenada incompleta.`;
        errors.push(msg);
        rows.push({ rowNumber: idx + 1, lat: null, lng: null, elevationMsl: null, error: msg });
        return;
      }
      const lng = Number(coord[0]);
      const lat = Number(coord[1]);
      const elev = coord.length >= 3 && coord[2] !== undefined ? Number(coord[2]) : null;
      const check = validateCoordinatePair(lat, lng);
      if (!check.valid) {
        const msg = `Vértice ${idx + 1}: ${check.error}`;
        errors.push(msg);
        rows.push({ rowNumber: idx + 1, lat, lng, elevationMsl: elev, error: msg });
        return;
      }
      if (elev !== null && Number.isFinite(elev)) elevations.push(elev);
      vertices.push([lng, lat]);
      rows.push({ rowNumber: idx + 1, lat, lng, elevationMsl: elev });
    });

    const polyCheck = validatePolygonVertices(vertices);
    if (!polyCheck.valid) {
      errors.push(`Validación geométrica: ${polyCheck.message}`);
    }

    const propName =
      typeof featureProps.name === 'string'
        ? featureProps.name
        : typeof featureProps.nombre === 'string'
          ? featureProps.nombre
          : fileName.replace(/\.[^.]+$/, '');

    const propElev =
      typeof featureProps.elevationMsl === 'number'
        ? featureProps.elevationMsl
        : elevations.length > 0
          ? Math.round(elevations.reduce((a, b) => a + b, 0) / elevations.length)
          : 0;

    return {
      fileName,
      format: 'geojson',
      suggestedName: propName,
      rows,
      errors,
      geometry: polyCheck.valid ? buildGeoPolygon(vertices) : null,
      center: polyCheck.valid ? computePolygonCenter(vertices) : null,
      areaHa: polyCheck.areaHa,
      areaM2: polyCheck.areaM2,
      averageElevationMsl: propElev,
      valid: errors.length === 0 && polyCheck.valid,
    };
  } catch {
    return {
      fileName,
      format: 'geojson',
      suggestedName: fileName.replace(/\.[^.]+$/, ''),
      rows: [],
      errors: ['No se pudo interpretar el archivo JSON/GeoJSON. Verifica la sintaxis.'],
      geometry: null,
      center: null,
      areaHa: 0,
      areaM2: 0,
      averageElevationMsl: 0,
      valid: false,
    };
  }
}

/** Lee y valida realmente archivos locales CSV, Excel (.xlsx) o GeoJSON (.geojson / .json) */
export async function parseGeographicFile(file: File): Promise<ParsedImportResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.geojson') || lower.endsWith('.json')) {
    const text = await file.text();
    return parseGeoJsonText(text, file.name);
  }

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
    });
    return parseTabularRecords(parsed.data, file.name, 'csv');
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return {
        fileName: file.name,
        format: 'xlsx',
        suggestedName: file.name.replace(/\.[^.]+$/, ''),
        rows: [],
        errors: ['El archivo Excel no contiene hojas de cálculo.'],
        geometry: null,
        center: null,
        areaHa: 0,
        areaM2: 0,
        averageElevationMsl: 0,
        valid: false,
      };
    }
    const sheet = workbook.Sheets[firstSheetName];
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    return parseTabularRecords(records, file.name, 'xlsx');
  }

  return {
    fileName: file.name,
    format: 'csv',
    suggestedName: file.name,
    rows: [],
    errors: ['Formato no soportado. Selecciona un archivo .csv, .xlsx o .geojson.'],
    geometry: null,
    center: null,
    areaHa: 0,
    areaM2: 0,
    averageElevationMsl: 0,
    valid: false,
  };
}

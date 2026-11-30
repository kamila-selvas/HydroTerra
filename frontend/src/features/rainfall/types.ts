// ─── Tipos de la feature Rainfall (RF-04) ─────────────────────────────────────
import type { DataProvenance } from '@/shared/types/domain.types';

export interface Coordenadas {
  lat: number;
  lng: number;
}

export interface Estacion {
  id: string;
  nombre: string;
  clave: string;
  municipio: string;
  estado: string;
  coordenadas: Coordenadas;
  altitud_m: number;
  activa: boolean;
  operador: string;
  fechaInstalacion: string;
  descripcion?: string;
  ultimaLectura?: string;
  ultimaPrecipitacion_mm?: number;
}

export interface EventoLluvia {
  id: string;
  estacionId: string;
  estacionNombre: string;
  parcelaId?: string;
  parcelaNombre?: string;
  fechaInicio: string;
  fechaFin: string;
  duracion_h: number;
  precipitacion_mm: number;
  intensidadMax_mmh: number;
  notas?: string;
  fuente: Extract<DataProvenance, 'measured' | 'estimated'>;
}

export interface ParcelaOption {
  id: string;
  nombre: string;
  municipio: string;
}

export interface PrecipDiaria {
  fecha: string;
  mm: number;
}

export type SystemImportField =
  | 'estacion_codigo'
  | 'fecha_inicio'
  | 'fecha_fin'
  | 'precipitacion_mm'
  | 'intensidad_mm_h';

export type ColumnMapping = Record<SystemImportField, string>;

export type RawImportRow = Record<string, unknown>;

export interface ParsedImportRow {
  rowIndex: number;
  raw: RawImportRow;
  estacionCodigo: string;
  estacionId?: string;
  estacionNombre?: string;
  fechaInicio: string;
  fechaFin: string;
  duracion_h?: number;
  precipitacion_mm?: number;
  intensidad_mm_h?: number;
  isValid: boolean;
  errors: string[];
}

export interface ImportResult {
  totalProcesadas: number;
  importadas: number;
  omitidas: number;
  fechaImportacion: string;
}

export type AgrupacionPeriodo = 'dia' | 'mes' | 'anio';

export interface RainfallHistoryFilters {
  estacionId?: string;
  parcelaId?: string;
  desde?: string;
  hasta?: string;
  agrupacion: AgrupacionPeriodo;
}

export interface RainfallHistorySeriesItem {
  periodo: string;
  sortKey: string;
  precipitacion_mm: number;
  intensidadMax_mmh: number;
  eventosCount: number;
}

export interface RainfallHistoryKpis {
  precipitacionTotal_mm: number;
  totalEventos: number;
  intensidadMax_mmh: number;
  duracionPromedio_h: number;
}

export interface RainfallHistoryResponse {
  eventos: EventoLluvia[];
  series: RainfallHistorySeriesItem[];
  kpis: RainfallHistoryKpis;
}

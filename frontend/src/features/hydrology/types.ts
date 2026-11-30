// ─── Tipos del módulo de Simulación Hidrológica (SCS-CN y Método Racional) ────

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

// ─── Tipos de la feature Comparison (RF-09) ───────────────────────────────────

export type TipoComparacion = 'intensidad' | 'fechas' | 'periodos'

export type MetodoHidrologico = 'SCS-CN' | 'Racional'

export interface ParcelaComparison {
  id: string
  nombre: string
  municipio: string
  area_ha: number
  cn: number
  pendiente_pct: number
  suelo: string
  cobertura: string
}

export interface EscenarioLluvia {
  id: string
  nombre: string
  descripcion: string
  tipo: TipoComparacion
  etiqueta: string
  precipitacion_mm: number
  duracion_h: number
  intensidad_mmh: number
  metodo: MetodoHidrologico
  fuente: 'estimado'
}

export interface SerieHidrologicaPoint {
  tiempo_h: number
  etiqueta: string
  precipitacion_mm: number
  escurrimiento_mm: number
  caudal_m3s: number
}

export interface ZonaAcumulacion {
  zona: string
  area_ha: number
}

export interface EscenarioMetricas {
  escenario: EscenarioLluvia
  S_mm: number
  Ia_mm: number
  laminaEscurrida_mm: number       // Q (mm)
  volumenEscurrido_m3: number      // m³
  infiltrado_mm: number            // P - Q (mm)
  volumenInfiltrado_m3: number     // m³
  caudalPico_m3s: number           // Qp (m³/s)
  areaAcumulacion_ha: number       // ha
  rutasFlujo: number               // nº de rutas
  coeficienteEscurrimiento: number // C
  serieTemporal: SerieHidrologicaPoint[]
  zonasAcumulacion: ZonaAcumulacion[]
}

export interface CambioRutaFlujo {
  id: string
  nombre: string
  sector: string
  longitud_m: number
  estado: 'aparece' | 'desaparece' | 'intensifica'
  escenarioBase: string
  escenarioComparado: string
  detalle: string
}

export interface ComparativaResponse {
  parcela: ParcelaComparison
  resultados: EscenarioMetricas[]
  cambiosRutas: CambioRutaFlujo[]
}

export interface SimulacionHistorial {
  id: string
  fecha: string // ISO relativo a new Date()
  parcelaId: string
  parcelaNombre: string
  escenarioId: string
  escenarioNombre: string
  precipitacion_mm: number
  duracion_h: number
  intensidad_mmh: number
  metodo: MetodoHidrologico
  usuario: string
  laminaEscurrida_mm: number
  volumenEscurrido_m3: number
  fuente: 'estimado'
}

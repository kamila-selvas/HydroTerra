// ─── Tipos de la feature Reports ──────────────────────────────────────────────

export type FormatoReporte = 'pdf' | 'excel' | 'csv'
export type EstadoReporte = 'pendiente' | 'generando' | 'listo' | 'error'

export interface ConfigReporte {
  titulo: string
  periodo_inicio: string
  periodo_fin: string
  estaciones: string[]
  escenarios: string[]
  incluir_graficas: boolean
  incluir_mapa: boolean
  formato: FormatoReporte
}

export interface Reporte {
  id: string
  titulo: string
  fechaGeneracion: string
  periodo: string
  formato: FormatoReporte
  estado: EstadoReporte
  url?: string
  tamano_kb?: number
}

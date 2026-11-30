// ─── Tipos de la feature Reports (RF-10) ──────────────────────────────────────
import type {
  EscenarioLluvia,
  EscenarioMetricas,
  ParcelaComparison,
} from '@/features/comparison/types'
import type {
  EventoLluvia,
  RainfallHistoryKpis,
  RainfallHistorySeriesItem,
} from '@/features/rainfall/types'

export type TipoReporte =
  | 'topografico'
  | 'pendientes'
  | 'precipitacion'
  | 'flujo'
  | 'escurrimiento'
  | 'susceptibilidad'
  | 'completo'

export type FormatoReporte = 'pdf' | 'excel'
export type EstadoReporte = 'pendiente' | 'generando' | 'listo' | 'error'

export interface SeccionesReporte {
  incluirMapas: boolean
  incluirGraficas: boolean
  incluirEstadisticas: boolean
  incluirTablas: boolean
}

export interface ConfigReporte {
  tipo: TipoReporte
  titulo: string
  parcelaId: string
  fechaInicio: string // YYYY-MM-DD
  fechaFin: string    // YYYY-MM-DD
  escenariosIds: string[]
  secciones: SeccionesReporte
  observaciones?: string
  formato: FormatoReporte
}

export interface Reporte {
  id: string
  titulo: string
  tipo: TipoReporte
  parcelaId: string
  parcelaNombre: string
  fechaGeneracion: string // ISO relativo a new Date()
  periodo: string
  formato: FormatoReporte
  estado: EstadoReporte
  tamano_kb: number
  configSnapshot: ConfigReporte
}

export interface ClasePendienteRow {
  clase: string
  rango_pct: string
  area_ha: number
  porcentaje_pct: number
  clasificacion: string
}

export interface ZonaSusceptibilidadRow {
  zona: string
  riesgoInundacion: 'Alto' | 'Medio' | 'Bajo'
  riesgoErosion: 'Alto' | 'Medio' | 'Bajo'
  area_ha: number
  porcentaje_pct: number
  recomendacion: string
}

export interface ReportPreviewData {
  parcela: ParcelaComparison
  escenariosDisponibles: EscenarioLluvia[]
  escenariosEvaluados: EscenarioMetricas[]
  lluviaKpis: RainfallHistoryKpis
  lluviaSeries: RainfallHistorySeriesItem[]
  lluviaEventos: EventoLluvia[]
  topografia: {
    cotaMin_m: number
    cotaMax_m: number
    cotaMedia_m: number
    desnivel_m: number
    pendienteMedia_pct: number
    pendienteMax_pct: number
    resolucionDem_m: number
    clasesPendiente: ClasePendienteRow[]
  }
  susceptibilidad: ZonaSusceptibilidadRow[]
}

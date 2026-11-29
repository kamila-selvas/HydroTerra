// ─── Tipos de la feature Comparison ───────────────────────────────────────────
import type { DataSource } from '@/shared/types/common'

export interface Escenario {
  id: string
  nombre: string
  descripcion: string
  parcelaId: string
  parcelaNombre: string
  fechaCreacion: string
  fuente: DataSource
  parametros: {
    cn: number          // Curve Number
    area_ha: number
    pendiente_pct: number
  }
}

export interface ResultadoEscenario {
  escenarioId: string
  fecha: string
  precipitacion_mm: number
  escurrimiento_mm: number
  volumen_m3: number
  fuente: DataSource
}

export interface ComparativaItem {
  periodo: string
  escenarios: {
    escenarioId: string
    nombre: string
    escurrimiento_mm: number
    volumen_m3: number
  }[]
}

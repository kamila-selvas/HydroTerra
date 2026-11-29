// ─── Tipos de la feature Rainfall ─────────────────────────────────────────────
import type { Coordenadas, DataSource } from '@/shared/types/common'

export interface Estacion {
  id: string
  nombre: string
  clave: string
  municipio: string
  estado: string
  coordenadas: Coordenadas
  altitud_m: number
  activa: boolean
  operador: string
  fechaInstalacion: string        // ISO date
  descripcion?: string
  ultimaLectura?: string          // ISO datetime
  ultimaPrecipitacion_mm?: number
}

export interface EventoLluvia {
  id: string
  estacionId: string
  estacionNombre: string
  fechaInicio: string   // ISO
  fechaFin: string      // ISO
  duracion_h: number
  precipitacion_mm: number
  intensidadMax_mmh: number
  fuente: DataSource
}

export interface RegistroDiario {
  id: string
  estacionId: string
  fecha: string         // ISO date
  precipitacion_mm: number
  temperatura_max_c?: number
  temperatura_min_c?: number
  humedad_pct?: number
  fuente: DataSource
}

/** Punto de la mini-gráfica: precipitación por día */
export interface PrecipDiaria {
  fecha: string   // 'dd/mm'
  mm: number
}

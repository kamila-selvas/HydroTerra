import type { TipoReporte } from '../types'

export interface ReportTypeMeta {
  id: TipoReporte
  rf: string
  nombre: string
  descripcion: string
  contieneDatosMedidos: boolean
  contieneDatosEstimados: boolean
  bloquesIncluidos: ('topografia' | 'precipitacion' | 'flujo_escurrimiento' | 'susceptibilidad')[]
}

export const REPORT_TYPES: ReportTypeMeta[] = [
  {
    id: 'topografico',
    rf: 'RF-10.1',
    nombre: 'Topográfico',
    descripcion: 'Relieve del terreno, cotas mín/máx, desnivel y características del DEM.',
    contieneDatosMedidos: false,
    contieneDatosEstimados: true,
    bloquesIncluidos: ['topografia'],
  },
  {
    id: 'pendientes',
    rf: 'RF-10.2',
    nombre: 'Pendientes y elevaciones',
    descripcion: 'Distribución de clases de pendiente (%), perfiles altitudinales y aptitud agrícola.',
    contieneDatosMedidos: false,
    contieneDatosEstimados: true,
    bloquesIncluidos: ['topografia'],
  },
  {
    id: 'precipitacion',
    rf: 'RF-10.3',
    nombre: 'Precipitación',
    descripcion: 'Eventos medidos, láminas acumuladas (mm), intensidades (mm/h) y serie histórica.',
    contieneDatosMedidos: true,
    contieneDatosEstimados: false,
    bloquesIncluidos: ['precipitacion'],
  },
  {
    id: 'flujo',
    rf: 'RF-10.4',
    nombre: 'Dirección y acumulación de flujo',
    descripcion: 'Red de drenaje superficial, número de rutas activas y áreas de acumulación (ha).',
    contieneDatosMedidos: false,
    contieneDatosEstimados: true,
    bloquesIncluidos: ['flujo_escurrimiento'],
  },
  {
    id: 'escurrimiento',
    rf: 'RF-10.5',
    nombre: 'Volumen de escurrimiento',
    descripcion: 'Balance hídrico SCS-CN: lámina Q (mm), volumen escurrido vs infiltrado (m³) y Qp (m³/s).',
    contieneDatosMedidos: false,
    contieneDatosEstimados: true,
    bloquesIncluidos: ['flujo_escurrimiento'],
  },
  {
    id: 'susceptibilidad',
    rf: 'RF-10.6',
    nombre: 'Zonas susceptibles a inundación/erosión',
    descripcion: 'Zonificación de riesgo por micro-sector, superficie afectada y medidas de mitigación.',
    contieneDatosMedidos: false,
    contieneDatosEstimados: true,
    bloquesIncluidos: ['susceptibilidad'],
  },
  {
    id: 'completo',
    rf: 'RF-10.1 – 10.6',
    nombre: 'Reporte completo',
    descripcion: 'Informe técnico integral con topografía, precipitación, flujo, escurrimiento y riesgo.',
    contieneDatosMedidos: true,
    contieneDatosEstimados: true,
    bloquesIncluidos: ['topografia', 'precipitacion', 'flujo_escurrimiento', 'susceptibilidad'],
  },
]

export function getReportTypeMeta(tipo: TipoReporte): ReportTypeMeta {
  return REPORT_TYPES.find((t) => t.id === tipo) ?? REPORT_TYPES[REPORT_TYPES.length - 1]
}

export function formatIsoDateLocal(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getDefaultReportDateRange(): { fechaInicio: string; fechaFin: string } {
  const hoy = new Date()
  const haceUnAnio = new Date(hoy)
  haceUnAnio.setFullYear(haceUnAnio.getFullYear() - 1)
  return {
    fechaInicio: formatIsoDateLocal(haceUnAnio),
    fechaFin: formatIsoDateLocal(hoy),
  }
}

export function slugifyFilename(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 60)
}

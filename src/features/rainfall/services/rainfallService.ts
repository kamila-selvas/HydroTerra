// ─── Mock service – Rainfall ───────────────────────────────────────────────────
// Cuando el backend esté listo, reemplaza cada función mock por:
//   apiClient.get<T>('/api/v1/...')  ·  apiClient.post / .put / .delete
// sin tocar los hooks ni los componentes.

import type {
  Estacion,
  EventoLluvia,
  RegistroDiario,
  PrecipDiaria,
  ParcelaOption,
  ParsedImportRow,
  ImportResult,
  RainfallHistoryFilters,
  RainfallHistoryResponse,
  RainfallHistorySeriesItem,
} from '../types'
import type { EstacionFormData, EventoLluviaFormData } from '../schemas'

const delay = (ms = 500) => new Promise<void>((r) => setTimeout(r, ms))

function relativeIso(daysAgo: number, hoursAgo = 0): string {
  const ms = (daysAgo * 24 + hoursAgo) * 3600 * 1000
  return new Date(Date.now() - ms).toISOString()
}

// ─── 8 estaciones en Chiapas ──────────────────────────────────────────────────

let ESTACIONES_DB: Estacion[] = [
  {
    id: 'est-001',
    nombre: 'Tuxtla Gutiérrez – Centro',
    clave: 'CHIS-001',
    municipio: 'Tuxtla Gutiérrez',
    estado: 'Chiapas',
    coordenadas: { lat: 16.7516, lng: -93.1156 },
    altitud_m: 553,
    activa: true,
    operador: 'SMN',
    fechaInstalacion: '2001-11-30',
    descripcion: 'Estación principal de la capital. Datos cada 10 minutos.',
    ultimaLectura: relativeIso(0, 0.5),
    ultimaPrecipitacion_mm: 0.0,
  },
  {
    id: 'est-002',
    nombre: 'San Cristóbal de las Casas',
    clave: 'CHIS-002',
    municipio: 'San Cristóbal de las Casas',
    estado: 'Chiapas',
    coordenadas: { lat: 16.7370, lng: -92.6376 },
    altitud_m: 2163,
    activa: true,
    operador: 'CONAGUA',
    fechaInstalacion: '2005-05-01',
    descripcion: 'Los Altos de Chiapas. Alta precipitación en temporada de lluvias.',
    ultimaLectura: relativeIso(0, 1.5),
    ultimaPrecipitacion_mm: 3.2,
  },
  {
    id: 'est-003',
    nombre: 'Tapachula – Puerto Madero',
    clave: 'CHIS-003',
    municipio: 'Tapachula',
    estado: 'Chiapas',
    coordenadas: { lat: 14.9057, lng: -92.2621 },
    altitud_m: 170,
    activa: true,
    operador: 'IMTA',
    fechaInstalacion: '2010-07-15',
    descripcion: 'Costa del Pacífico, zona tropical húmeda. Mayor precipitación anual del estado.',
    ultimaLectura: relativeIso(0, 0.25),
    ultimaPrecipitacion_mm: 12.4,
  },
  {
    id: 'est-004',
    nombre: 'Palenque – Zona Arqueológica',
    clave: 'CHIS-004',
    municipio: 'Palenque',
    estado: 'Chiapas',
    coordenadas: { lat: 17.5069, lng: -91.9823 },
    altitud_m: 60,
    activa: true,
    operador: 'CONAGUA',
    fechaInstalacion: '2008-03-20',
    descripcion: 'Selva Lacandona, zona norte. Clima cálido húmedo.',
    ultimaLectura: relativeIso(0, 2),
    ultimaPrecipitacion_mm: 8.6,
  },
  {
    id: 'est-005',
    nombre: 'Comitán de Domínguez',
    clave: 'CHIS-005',
    municipio: 'Comitán de Domínguez',
    estado: 'Chiapas',
    coordenadas: { lat: 16.2522, lng: -92.1328 },
    altitud_m: 1630,
    activa: true,
    operador: 'CONAGUA',
    fechaInstalacion: '2007-09-10',
    descripcion: 'Altiplano Central. Frontera con Guatemala.',
    ultimaLectura: relativeIso(0, 3),
    ultimaPrecipitacion_mm: 1.0,
  },
  {
    id: 'est-006',
    nombre: 'Arriaga – Valle del Pacífico',
    clave: 'CHIS-006',
    municipio: 'Arriaga',
    estado: 'Chiapas',
    coordenadas: { lat: 16.2342, lng: -93.9008 },
    altitud_m: 20,
    activa: false,
    operador: 'CONAGUA',
    fechaInstalacion: '2003-04-05',
    descripcion: 'Estación inactiva por mantenimiento. Costa Pacífico poniente.',
    ultimaLectura: relativeIso(45, 0),
    ultimaPrecipitacion_mm: 0.0,
  },
  {
    id: 'est-007',
    nombre: 'Ocosingo – Cañadas',
    clave: 'CHIS-007',
    municipio: 'Ocosingo',
    estado: 'Chiapas',
    coordenadas: { lat: 16.9074, lng: -92.0952 },
    altitud_m: 940,
    activa: true,
    operador: 'IMTA',
    fechaInstalacion: '2012-11-01',
    descripcion: 'Centro-oriente, zona de cañadas. Alta biodiversidad.',
    ultimaLectura: relativeIso(0, 1.25),
    ultimaPrecipitacion_mm: 5.8,
  },
  {
    id: 'est-008',
    nombre: 'Tonalá – Llanura Costera',
    clave: 'CHIS-008',
    municipio: 'Tonalá',
    estado: 'Chiapas',
    coordenadas: { lat: 16.0978, lng: -93.7566 },
    altitud_m: 20,
    activa: true,
    operador: 'SMN',
    fechaInstalacion: '2015-02-14',
    descripcion: 'Llanura costera del Pacífico poniente. Monitoreo de ciclones tropicales.',
    ultimaLectura: relativeIso(0, 0.75),
    ultimaPrecipitacion_mm: 0.4,
  },
]

// ─── Generador de historial diario (14 días) ───────────────────────────────────

function seedRng(estId: string): () => number {
  let h = estId.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0)
  return () => {
    h = (Math.imul(48271, h)) | 0
    return (h >>> 0) / 0xffffffff
  }
}

export function generarPrecipitacionReciente(estacionId: string, dias = 14): PrecipDiaria[] {
  const rng = seedRng(estacionId)
  const hoy = new Date()
  return Array.from({ length: dias }, (_, i) => {
    const d = new Date(hoy)
    d.setDate(d.getDate() - (dias - 1 - i))
    const raw = rng() * rng() * 30     // distribución log-normal aproximada
    return {
      fecha: d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' }),
      mm: parseFloat(raw.toFixed(1)),
    }
  })
}

// ─── Parcelas de referencia (opcional en registro) ────────────────────────────

export const MOCK_PARCELAS: ParcelaOption[] = [
  { id: 'par-001', nombre: 'Parcela Norte – Maíz', municipio: 'Cintalapa' },
  { id: 'par-002', nombre: 'Parcela Sur – Frijol', municipio: 'Jiquipilas' },
  { id: 'par-003', nombre: 'Parcela Los Altos – Café', municipio: 'San Cristóbal' },
  { id: 'par-004', nombre: 'Parcela Costa – Pastizal', municipio: 'Tapachula' },
]

// ─── Eventos de lluvia ────────────────────────────────────────────────────────

const EVENTOS_BASE: EventoLluvia[] = [
  {
    id: 'evt-005', estacionId: 'est-007', estacionNombre: 'Ocosingo – Cañadas',
    fechaInicio: relativeIso(1, 8), fechaFin: relativeIso(1, 2.5),
    duracion_h: 5.5, precipitacion_mm: 28.9, intensidadMax_mmh: 11.3, fuente: 'estimado',
  },
  {
    id: 'evt-004', estacionId: 'est-004', estacionNombre: 'Palenque – Zona Arqueológica',
    parcelaId: 'par-004', parcelaNombre: 'Parcela Costa – Pastizal',
    fechaInicio: relativeIso(4, 12), fechaFin: relativeIso(4, 3.5),
    duracion_h: 8.5, precipitacion_mm: 55.2, intensidadMax_mmh: 15.8, fuente: 'medido',
  },
  {
    id: 'evt-003', estacionId: 'est-003', estacionNombre: 'Tapachula – Puerto Madero',
    fechaInicio: relativeIso(9, 10), fechaFin: relativeIso(9, 2),
    duracion_h: 8.0, precipitacion_mm: 89.5, intensidadMax_mmh: 32.4, fuente: 'estimado',
  },
  {
    id: 'evt-002', estacionId: 'est-002', estacionNombre: 'San Cristóbal de las Casas',
    parcelaId: 'par-003', parcelaNombre: 'Parcela Los Altos – Café',
    fechaInicio: relativeIso(15, 14), fechaFin: relativeIso(15, 6),
    duracion_h: 8.0, precipitacion_mm: 67.8, intensidadMax_mmh: 24.1, fuente: 'medido',
  },
  {
    id: 'evt-001', estacionId: 'est-001', estacionNombre: 'Tuxtla Gutiérrez – Centro',
    parcelaId: 'par-001', parcelaNombre: 'Parcela Norte – Maíz',
    fechaInicio: relativeIso(22, 10), fechaFin: relativeIso(22, 3.5),
    duracion_h: 6.5, precipitacion_mm: 42.3, intensidadMax_mmh: 18.6, fuente: 'medido',
  },
]

function generarEventosHistoricosChiapas(): EventoLluvia[] {
  const rng = seedRng('chiapas-24-months-history')
  const generados: EventoLluvia[] = []
  const estacionesActivas = ESTACIONES_DB.filter((e) => e.activa)
  const hoy = new Date()

  // Últimos 24 meses hasta hoy
  for (let mOffset = 23; mOffset >= 0; mOffset--) {
    const ref = new Date(hoy.getFullYear(), hoy.getMonth() - mOffset, 1)
    const year = ref.getFullYear()
    const month = ref.getMonth()

    // Temporada de lluvias en Chiapas: mayo (4) a octubre (9)
    const isRainySeason = month >= 4 && month <= 9
    const eventsInMonth = isRainySeason
      ? 7 + Math.floor(rng() * 6)
      : 1 + Math.floor(rng() * 3)

    const maxDay =
      year === hoy.getFullYear() && month === hoy.getMonth()
        ? Math.max(1, hoy.getDate() - 1)
        : 27

    for (let i = 0; i < eventsInMonth; i++) {
      const est = estacionesActivas[Math.floor(rng() * estacionesActivas.length)]
      const assignParcela = rng() > 0.35
      const parcela = assignParcela
        ? MOCK_PARCELAS[Math.floor(rng() * MOCK_PARCELAS.length)]
        : undefined

      const day = 1 + Math.floor(rng() * maxDay)
      const startHour = 6 + Math.floor(rng() * 12)
      const duracion_h = parseFloat(
        ((isRainySeason ? 2.5 : 1.0) + rng() * (isRainySeason ? 7.5 : 3.5)).toFixed(2),
      )

      const start = new Date(year, month, day, startHour, 0, 0)
      const end = new Date(start.getTime() + duracion_h * 3600 * 1000)
      if (end.getTime() > hoy.getTime()) continue

      const baseRain = isRainySeason ? 18 + rng() * 78 : 3 + rng() * 18
      const precipitacion_mm = parseFloat(baseRain.toFixed(1))
      const intensidadMax_mmh = parseFloat(
        ((precipitacion_mm / duracion_h) * (1.2 + rng() * 1.1)).toFixed(1),
      )

      generados.push({
        id: `evt-hist-${year}-${month}-${i}`,
        estacionId: est.id,
        estacionNombre: est.nombre,
        parcelaId: parcela?.id,
        parcelaNombre: parcela?.nombre,
        fechaInicio: start.toISOString(),
        fechaFin: end.toISOString(),
        duracion_h,
        precipitacion_mm,
        intensidadMax_mmh,
        fuente: rng() > 0.22 ? 'medido' : 'estimado',
      })
    }
  }

  return [...EVENTOS_BASE, ...generados].sort(
    (a, b) => new Date(b.fechaInicio).getTime() - new Date(a.fechaInicio).getTime(),
  )
}

let EVENTOS_DB: EventoLluvia[] = generarEventosHistoricosChiapas()

// ─── Generador de registros diarios ──────────────────────────────────────────

function generarRegistrosDiarios(): RegistroDiario[] {
  const registros: RegistroDiario[] = []
  const hoy = new Date()
  const fechaBase = new Date(hoy)
  fechaBase.setDate(fechaBase.getDate() - 364)
  for (let d = 0; d < 365; d++) {
    const fecha = new Date(fechaBase)
    fecha.setDate(fecha.getDate() + d)
    const mes = fecha.getMonth()
    for (const est of ESTACIONES_DB.slice(0, 4)) {
      const lluviaMes = mes >= 4 && mes <= 9 ? Math.random() * 25 : Math.random() * 5
      if (lluviaMes > 0.5) {
        registros.push({
          id: `reg-${est.id}-${d}`,
          estacionId: est.id,
          fecha: fecha.toISOString().split('T')[0],
          precipitacion_mm: parseFloat(lluviaMes.toFixed(1)),
          temperatura_max_c: 22 + Math.random() * 12,
          temperatura_min_c: 12 + Math.random() * 8,
          humedad_pct: 55 + Math.random() * 35,
          fuente: Math.random() > 0.2 ? 'medido' : 'estimado',
        })
      }
    }
  }
  return registros
}

export const MOCK_REGISTROS = generarRegistrosDiarios()

// ─── API simulada (swappable) ─────────────────────────────────────────────────

export async function getEstaciones(): Promise<Estacion[]> {
  await delay()
  // return apiClient.get<Estacion[]>('/api/v1/estaciones')
  return [...ESTACIONES_DB]
}

export async function getEstacion(id: string): Promise<Estacion> {
  await delay(300)
  const est = ESTACIONES_DB.find((e) => e.id === id)
  if (!est) throw new Error(`Estación ${id} no encontrada`)
  return { ...est }
}

export async function crearEstacion(data: EstacionFormData): Promise<Estacion> {
  await delay(700)
  const nueva: Estacion = {
    id: `est-${Date.now()}`,
    nombre: data.nombre,
    clave: data.clave,
    municipio: data.municipio,
    estado: data.estado,
    coordenadas: { lat: data.lat, lng: data.lng },
    altitud_m: data.altitud_m,
    activa: true,
    operador: data.operador,
    fechaInstalacion: new Date().toISOString().split('T')[0],
    descripcion: data.descripcion,
    ultimaLectura: undefined,
    ultimaPrecipitacion_mm: undefined,
  }
  ESTACIONES_DB = [...ESTACIONES_DB, nueva]
  return nueva
}

export async function actualizarEstacion(
  id: string,
  data: Partial<EstacionFormData>,
): Promise<Estacion> {
  await delay(600)
  ESTACIONES_DB = ESTACIONES_DB.map((e) =>
    e.id !== id
      ? e
      : {
          ...e,
          nombre: data.nombre ?? e.nombre,
          clave: data.clave ?? e.clave,
          municipio: data.municipio ?? e.municipio,
          estado: data.estado ?? e.estado,
          coordenadas: {
            lat: data.lat ?? e.coordenadas.lat,
            lng: data.lng ?? e.coordenadas.lng,
          },
          altitud_m: data.altitud_m ?? e.altitud_m,
          operador: data.operador ?? e.operador,
          descripcion: data.descripcion ?? e.descripcion,
        },
  )
  return getEstacion(id)
}

export async function desactivarEstacion(id: string): Promise<Estacion> {
  await delay(400)
  ESTACIONES_DB = ESTACIONES_DB.map((e) =>
    e.id === id ? { ...e, activa: false } : e,
  )
  return getEstacion(id)
}

export async function getParcelas(): Promise<ParcelaOption[]> {
  await delay(200)
  return [...MOCK_PARCELAS]
}

export async function getEventos(filtros?: {
  estacionId?: string
  desde?: string
  hasta?: string
  limit?: number
}): Promise<EventoLluvia[]> {
  await delay()
  let eventos = [...EVENTOS_DB]
  if (filtros?.estacionId) eventos = eventos.filter((e) => e.estacionId === filtros.estacionId)
  if (filtros?.limit) eventos = eventos.slice(0, filtros.limit)
  return eventos
}

export async function getRegistros(filtros?: {
  estacionId?: string
}): Promise<RegistroDiario[]> {
  await delay()
  let regs = [...MOCK_REGISTROS]
  if (filtros?.estacionId) regs = regs.filter((r) => r.estacionId === filtros.estacionId)
  return regs.slice(0, 500)
}

export async function crearEventoLluvia(data: EventoLluviaFormData): Promise<EventoLluvia> {
  await delay(600)
  const estacion = ESTACIONES_DB.find((e) => e.id === data.estacionId)
  if (!estacion) throw new Error('Estación seleccionada no encontrada')

  const parcela = data.parcelaId
    ? MOCK_PARCELAS.find((p) => p.id === data.parcelaId)
    : undefined

  const msDiff =
    new Date(data.fechaFin).getTime() - new Date(data.fechaInicio).getTime()
  const duracion_h = parseFloat((msDiff / (1000 * 60 * 60)).toFixed(2))

  const nuevo: EventoLluvia = {
    id: `evt-${Date.now()}`,
    estacionId: estacion.id,
    estacionNombre: estacion.nombre,
    parcelaId: parcela?.id,
    parcelaNombre: parcela?.nombre,
    fechaInicio: data.fechaInicio,
    fechaFin: data.fechaFin,
    duracion_h,
    precipitacion_mm: data.precipitacion_mm,
    intensidadMax_mmh: data.intensidadMax_mmh,
    notas: data.notas?.trim() || undefined,
    fuente: 'medido',
  }

  EVENTOS_DB = [nuevo, ...EVENTOS_DB]
  return nuevo
}

export async function importRainfallEvents(
  rows: ParsedImportRow[],
  totalProcesadas: number,
): Promise<ImportResult> {
  await delay(900)
  const validas = rows.filter((r) => r.isValid && r.estacionId && r.estacionNombre)

  const nuevosEventos: EventoLluvia[] = validas.map((r, idx) => ({
    id: `evt-imp-${Date.now()}-${idx}`,
    estacionId: r.estacionId!,
    estacionNombre: r.estacionNombre!,
    fechaInicio: r.fechaInicio,
    fechaFin: r.fechaFin,
    duracion_h: r.duracion_h ?? 1,
    precipitacion_mm: r.precipitacion_mm ?? 0,
    intensidadMax_mmh: r.intensidad_mm_h ?? 0,
    fuente: 'medido',
  }))

  EVENTOS_DB = [...nuevosEventos, ...EVENTOS_DB]

  return {
    totalProcesadas,
    importadas: nuevosEventos.length,
    omitidas: totalProcesadas - nuevosEventos.length,
    fechaImportacion: new Date().toISOString(),
  }
}

export async function getRainfallHistory(
  filters: RainfallHistoryFilters,
): Promise<RainfallHistoryResponse> {
  await delay(450)

  const desdeTs = filters.desde ? new Date(`${filters.desde}T00:00:00`).getTime() : null
  const hastaTs = filters.hasta ? new Date(`${filters.hasta}T23:59:59`).getTime() : null

  const eventos = EVENTOS_DB.filter((evt) => {
    if (filters.estacionId && evt.estacionId !== filters.estacionId) return false
    if (filters.parcelaId && evt.parcelaId !== filters.parcelaId) return false
    const ts = new Date(evt.fechaInicio).getTime()
    if (desdeTs !== null && ts < desdeTs) return false
    if (hastaTs !== null && ts > hastaTs) return false
    return true
  })

  const totalEventos = eventos.length
  const precipitacionTotal_mm = parseFloat(
    eventos.reduce((acc, e) => acc + e.precipitacion_mm, 0).toFixed(1),
  )
  const intensidadMax_mmh =
    totalEventos > 0
      ? parseFloat(Math.max(...eventos.map((e) => e.intensidadMax_mmh)).toFixed(1))
      : 0
  const duracionPromedio_h =
    totalEventos > 0
      ? parseFloat(
          (eventos.reduce((acc, e) => acc + e.duracion_h, 0) / totalEventos).toFixed(2),
        )
      : 0

  const buckets = new Map<string, RainfallHistorySeriesItem>()

  for (const evt of eventos) {
    const d = new Date(evt.fechaInicio)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')

    let sortKey = ''
    let periodo = ''

    if (filters.agrupacion === 'dia') {
      sortKey = `${year}-${month}-${day}`
      periodo = `${day}/${month}/${year}`
    } else if (filters.agrupacion === 'mes') {
      sortKey = `${year}-${month}`
      periodo = `${month}/${year}`
    } else {
      sortKey = `${year}`
      periodo = `${year}`
    }

    const prev = buckets.get(sortKey)
    if (!prev) {
      buckets.set(sortKey, {
        periodo,
        sortKey,
        precipitacion_mm: parseFloat(evt.precipitacion_mm.toFixed(1)),
        intensidadMax_mmh: parseFloat(evt.intensidadMax_mmh.toFixed(1)),
        eventosCount: 1,
      })
    } else {
      prev.precipitacion_mm = parseFloat((prev.precipitacion_mm + evt.precipitacion_mm).toFixed(1))
      prev.intensidadMax_mmh = parseFloat(
        Math.max(prev.intensidadMax_mmh, evt.intensidadMax_mmh).toFixed(1),
      )
      prev.eventosCount += 1
    }
  }

  const series = Array.from(buckets.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey),
  )

  return {
    eventos,
    series,
    kpis: {
      precipitacionTotal_mm,
      totalEventos,
      intensidadMax_mmh,
      duracionPromedio_h,
    },
  }
}

export async function actualizarEventoLluvia(
  id: string,
  data: EventoLluviaFormData,
): Promise<EventoLluvia> {
  await delay(500)
  const estacion = ESTACIONES_DB.find((e) => e.id === data.estacionId)
  if (!estacion) throw new Error('Estación seleccionada no encontrada')

  const parcela = data.parcelaId
    ? MOCK_PARCELAS.find((p) => p.id === data.parcelaId)
    : undefined

  const msDiff =
    new Date(data.fechaFin).getTime() - new Date(data.fechaInicio).getTime()
  const duracion_h = parseFloat((msDiff / (1000 * 60 * 60)).toFixed(2))

  let updated: EventoLluvia | undefined
  EVENTOS_DB = EVENTOS_DB.map((evt) => {
    if (evt.id !== id) return evt
    updated = {
      ...evt,
      estacionId: estacion.id,
      estacionNombre: estacion.nombre,
      parcelaId: parcela?.id,
      parcelaNombre: parcela?.nombre,
      fechaInicio: data.fechaInicio,
      fechaFin: data.fechaFin,
      duracion_h,
      precipitacion_mm: data.precipitacion_mm,
      intensidadMax_mmh: data.intensidadMax_mmh,
      notas: data.notas?.trim() || undefined,
    }
    return updated
  })

  if (!updated) throw new Error(`Evento ${id} no encontrado`)
  return updated
}

export async function eliminarEventoLluvia(id: string): Promise<void> {
  await delay(400)
  EVENTOS_DB = EVENTOS_DB.filter((evt) => evt.id !== id)
}

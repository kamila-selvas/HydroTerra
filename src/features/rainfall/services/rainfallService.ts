// ─── Mock service – Rainfall ───────────────────────────────────────────────────
// Cuando el backend esté listo, reemplaza las funciones mock por:
//   apiClient.get<T>('/api/v1/estaciones')
// sin tocar los componentes que consumen estos hooks.

import type { Estacion, EventoLluvia, RegistroDiario } from '../types'

const delay = (ms = 600) => new Promise((r) => setTimeout(r, ms))

export const MOCK_ESTACIONES: Estacion[] = [
  {
    id: 'est-001',
    nombre: 'Estación Cintalapa',
    clave: 'CHIS-001',
    municipio: 'Cintalapa de Figueroa',
    estado: 'Chiapas',
    coordenadas: { lat: 16.6861, lng: -93.7191 },
    altitud_m: 620,
    activa: true,
    operador: 'CONAGUA',
    fechaInstalacion: '2010-03-15',
  },
  {
    id: 'est-002',
    nombre: 'Estación Jiquipilas',
    clave: 'CHIS-002',
    municipio: 'Jiquipilas',
    estado: 'Chiapas',
    coordenadas: { lat: 16.6494, lng: -93.5805 },
    altitud_m: 540,
    activa: true,
    operador: 'IMTA',
    fechaInstalacion: '2012-07-20',
  },
  {
    id: 'est-003',
    nombre: 'Estación Ocozocuautla',
    clave: 'CHIS-003',
    municipio: 'Ocozocuautla de Espinosa',
    estado: 'Chiapas',
    coordenadas: { lat: 16.7667, lng: -93.3667 },
    altitud_m: 710,
    activa: false,
    operador: 'CONAGUA',
    fechaInstalacion: '2008-01-10',
  },
  {
    id: 'est-004',
    nombre: 'Estación San Cristóbal',
    clave: 'CHIS-004',
    municipio: 'San Cristóbal de las Casas',
    estado: 'Chiapas',
    coordenadas: { lat: 16.7370, lng: -92.6376 },
    altitud_m: 2163,
    activa: true,
    operador: 'CONAGUA',
    fechaInstalacion: '2005-05-01',
  },
  {
    id: 'est-005',
    nombre: 'Estación Tuxtla Gutiérrez',
    clave: 'CHIS-005',
    municipio: 'Tuxtla Gutiérrez',
    estado: 'Chiapas',
    coordenadas: { lat: 16.7516, lng: -93.1156 },
    altitud_m: 553,
    activa: true,
    operador: 'SMN',
    fechaInstalacion: '2001-11-30',
  },
]

export const MOCK_EVENTOS: EventoLluvia[] = [
  {
    id: 'evt-001',
    estacionId: 'est-001',
    estacionNombre: 'Cintalapa',
    fechaInicio: '2024-09-15T14:00:00',
    fechaFin: '2024-09-15T20:30:00',
    duracion_h: 6.5,
    precipitacion_mm: 42.3,
    intensidadMax_mmh: 18.6,
    fuente: 'medido',
  },
  {
    id: 'evt-002',
    estacionId: 'est-002',
    estacionNombre: 'Jiquipilas',
    fechaInicio: '2024-09-20T08:00:00',
    fechaFin: '2024-09-20T16:00:00',
    duracion_h: 8.0,
    precipitacion_mm: 67.8,
    intensidadMax_mmh: 24.1,
    fuente: 'medido',
  },
  {
    id: 'evt-003',
    estacionId: 'est-003',
    estacionNombre: 'Ocozocuautla',
    fechaInicio: '2024-10-02T18:00:00',
    fechaFin: '2024-10-03T02:00:00',
    duracion_h: 8.0,
    precipitacion_mm: 89.5,
    intensidadMax_mmh: 32.4,
    fuente: 'estimado',
  },
  {
    id: 'evt-004',
    estacionId: 'est-004',
    estacionNombre: 'San Cristóbal',
    fechaInicio: '2024-10-10T10:00:00',
    fechaFin: '2024-10-10T18:30:00',
    duracion_h: 8.5,
    precipitacion_mm: 55.2,
    intensidadMax_mmh: 15.8,
    fuente: 'medido',
  },
  {
    id: 'evt-005',
    estacionId: 'est-005',
    estacionNombre: 'Tuxtla Gutiérrez',
    fechaInicio: '2024-11-01T12:00:00',
    fechaFin: '2024-11-01T17:30:00',
    duracion_h: 5.5,
    precipitacion_mm: 28.9,
    intensidadMax_mmh: 11.3,
    fuente: 'estimado',
  },
]

// Genera registros diarios de ejemplo para un año
function generarRegistrosDiarios(): RegistroDiario[] {
  const registros: RegistroDiario[] = []
  const estaciones = MOCK_ESTACIONES.slice(0, 3)
  const fechaBase = new Date('2024-01-01')
  for (let d = 0; d < 365; d++) {
    const fecha = new Date(fechaBase)
    fecha.setDate(fecha.getDate() + d)
    for (const est of estaciones) {
      // Lluvia estacional: mayor en verano/otoño (meses 5-10)
      const mes = fecha.getMonth()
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

// ─── Funciones de servicio (swappable por fetch) ───────────────────────────────

export async function getEstaciones(): Promise<Estacion[]> {
  await delay()
  // return apiClient.get<Estacion[]>('/api/v1/estaciones')
  return MOCK_ESTACIONES
}

export async function getEstacion(id: string): Promise<Estacion> {
  await delay()
  const est = MOCK_ESTACIONES.find((e) => e.id === id)
  if (!est) throw new Error(`Estación ${id} no encontrada`)
  return est
}

export async function getEventos(filtros?: {
  estacionId?: string
  desde?: string
  hasta?: string
}): Promise<EventoLluvia[]> {
  await delay()
  let eventos = [...MOCK_EVENTOS]
  if (filtros?.estacionId) {
    eventos = eventos.filter((e) => e.estacionId === filtros.estacionId)
  }
  return eventos
}

export async function getRegistros(filtros?: {
  estacionId?: string
  desde?: string
  hasta?: string
}): Promise<RegistroDiario[]> {
  await delay()
  let regs = [...MOCK_REGISTROS]
  if (filtros?.estacionId) {
    regs = regs.filter((r) => r.estacionId === filtros.estacionId)
  }
  return regs.slice(0, 500)
}

export async function crearEventoLluvia(
  data: Omit<EventoLluvia, 'id'>,
): Promise<EventoLluvia> {
  await delay(800)
  return { ...data, id: `evt-${Date.now()}` }
}

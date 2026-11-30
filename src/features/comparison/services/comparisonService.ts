// ─── Mock service – Comparison (RF-09) ────────────────────────────────────────
// Cuando exista el backend FastAPI, reemplazar el cuerpo de cada función por
// llamadas a `apiClient.get('/api/v1/comparativas/...')` sin tocar componentes.

import { evaluarEscenarioEnParcela } from '../lib/hydrology'
import type {
  CambioRutaFlujo,
  ComparativaResponse,
  EscenarioLluvia,
  EscenarioMetricas,
  ParcelaComparison,
  SimulacionHistorial,
  TipoComparacion,
} from '../types'

const delay = (ms = 450) => new Promise<void>((r) => setTimeout(r, ms))

function relativeIso(daysAgo: number, hoursAgo = 0): string {
  return new Date(Date.now() - (daysAgo * 24 + hoursAgo) * 3600 * 1000).toISOString()
}

function relativeDateLabel(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 3600 * 1000).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// ─── Parcelas agrícolas de Chiapas ────────────────────────────────────────────

export const MOCK_PARCELAS_COMPARISON: ParcelaComparison[] = [
  {
    id: 'par-001',
    nombre: 'Parcela Norte – Maíz',
    municipio: 'Cintalapa de Figueroa',
    area_ha: 14.5,
    cn: 78,
    pendiente_pct: 3.4,
    suelo: 'Franco arcilloso (Grupo C)',
    cobertura: 'Maíz de temporal en surcos',
  },
  {
    id: 'par-002',
    nombre: 'Parcela Sur – Frijol',
    municipio: 'Jiquipilas',
    area_ha: 10.2,
    cn: 74,
    pendiente_pct: 2.8,
    suelo: 'Franco limoso (Grupo B)',
    cobertura: 'Frijol con labranza de conservación',
  },
  {
    id: 'par-003',
    nombre: 'Parcela Los Altos – Café',
    municipio: 'San Cristóbal de las Casas',
    area_ha: 8.6,
    cn: 68,
    pendiente_pct: 8.5,
    suelo: 'Andosol húmedo (Grupo B)',
    cobertura: 'Cafetal bajo sombra con hojarasca',
  },
  {
    id: 'par-004',
    nombre: 'Parcela Costa – Pastizal',
    municipio: 'Tapachula',
    area_ha: 22.0,
    cn: 82,
    pendiente_pct: 1.9,
    suelo: 'Arcilloso pesado (Grupo D)',
    cobertura: 'Pastizal inducido con compactación media',
  },
]

// ─── Catálogo de escenarios por tipo de comparación ───────────────────────────

function buildEscenariosPorTipo(tipo: TipoComparacion): EscenarioLluvia[] {
  if (tipo === 'intensidad') {
    return [
      {
        id: 'int-baja',
        nombre: 'Lluvia Baja',
        descripcion: 'Evento ligero frecuente en inicio o cierre de temporada.',
        tipo: 'intensidad',
        etiqueta: 'Baja (20 mm)',
        precipitacion_mm: 20,
        duracion_h: 2.0,
        intensidad_mmh: 10.0,
        metodo: 'SCS-CN',
        fuente: 'estimado',
      },
      {
        id: 'int-media',
        nombre: 'Lluvia Media',
        descripcion: 'Tormenta convectiva moderada típica de Chiapas (mayo–octubre).',
        tipo: 'intensidad',
        etiqueta: 'Media (60 mm)',
        precipitacion_mm: 60,
        duracion_h: 3.0,
        intensidad_mmh: 20.0,
        metodo: 'SCS-CN',
        fuente: 'estimado',
      },
      {
        id: 'int-alta',
        nombre: 'Lluvia Alta',
        descripcion: 'Tormenta intensa con alto potencial de escurrimiento superficial.',
        tipo: 'intensidad',
        etiqueta: 'Alta (120 mm)',
        precipitacion_mm: 120,
        duracion_h: 4.0,
        intensidad_mmh: 30.0,
        metodo: 'SCS-CN',
        fuente: 'estimado',
      },
      {
        id: 'int-extrema',
        nombre: 'Tormenta Extrema',
        descripcion: 'Evento extraordinario asociado a onda tropical o ciclón.',
        tipo: 'intensidad',
        etiqueta: 'Extrema (180 mm)',
        precipitacion_mm: 180,
        duracion_h: 4.5,
        intensidad_mmh: 40.0,
        metodo: 'SCS-CN',
        fuente: 'estimado',
      },
    ]
  }

  if (tipo === 'fechas') {
    return [
      {
        id: 'fec-01',
        nombre: `Evento ${relativeDateLabel(18)}`,
        descripcion: 'Tormenta vespertina reciente registrada en red estatal.',
        tipo: 'fechas',
        etiqueta: relativeDateLabel(18),
        precipitacion_mm: 38.5,
        duracion_h: 2.5,
        intensidad_mmh: 15.4,
        metodo: 'SCS-CN',
        fuente: 'estimado',
      },
      {
        id: 'fec-02',
        nombre: `Evento ${relativeDateLabel(54)}`,
        descripcion: 'Precipitación prolongada de frente húmedo del Pacífico.',
        tipo: 'fechas',
        etiqueta: relativeDateLabel(54),
        precipitacion_mm: 74.0,
        duracion_h: 3.5,
        intensidad_mmh: 21.1,
        metodo: 'SCS-CN',
        fuente: 'estimado',
      },
      {
        id: 'fec-03',
        nombre: `Evento ${relativeDateLabel(102)}`,
        descripcion: 'Lluvia torrencial de pico de temporada húmeda.',
        tipo: 'fechas',
        etiqueta: relativeDateLabel(102),
        precipitacion_mm: 112.0,
        duracion_h: 4.0,
        intensidad_mmh: 28.0,
        metodo: 'SCS-CN',
        fuente: 'estimado',
      },
      {
        id: 'fec-04',
        nombre: `Evento ${relativeDateLabel(165)}`,
        descripcion: 'Evento de transición al arranque del temporal.',
        tipo: 'fechas',
        etiqueta: relativeDateLabel(165),
        precipitacion_mm: 24.0,
        duracion_h: 2.0,
        intensidad_mmh: 12.0,
        metodo: 'Racional',
        fuente: 'estimado',
      },
    ]
  }

  return [
    {
      id: 'per-estiaje',
      nombre: 'Estiaje (Nov–Abr)',
      descripcion: 'Lluvias aisladas de baja lámina con alta capacidad de infiltración.',
      tipo: 'periodos',
      etiqueta: 'Nov–Abr',
      precipitacion_mm: 22,
      duracion_h: 2.0,
      intensidad_mmh: 11.0,
      metodo: 'SCS-CN',
      fuente: 'estimado',
    },
    {
      id: 'per-siembra',
      nombre: 'Siembra P–V (May–Jun)',
      descripcion: 'Suelo recién preparado y primeras tormentas del ciclo.',
      tipo: 'periodos',
      etiqueta: 'May–Jun',
      precipitacion_mm: 58,
      duracion_h: 3.0,
      intensidad_mmh: 19.3,
      metodo: 'SCS-CN',
      fuente: 'estimado',
    },
    {
      id: 'per-canicula',
      nombre: 'Canícula (Jul–Ago)',
      descripcion: 'Eventos breves pero intensos con menor lámina acumulada.',
      tipo: 'periodos',
      etiqueta: 'Jul–Ago',
      precipitacion_mm: 42,
      duracion_h: 2.0,
      intensidad_mmh: 21.0,
      metodo: 'SCS-CN',
      fuente: 'estimado',
    },
    {
      id: 'per-cosecha',
      nombre: 'Pico / Cosecha (Sep–Oct)',
      descripcion: 'Máxima saturación del suelo y mayor riesgo de encharcamiento.',
      tipo: 'periodos',
      etiqueta: 'Sep–Oct',
      precipitacion_mm: 125,
      duracion_h: 4.5,
      intensidad_mmh: 27.8,
      metodo: 'SCS-CN',
      fuente: 'estimado',
    },
  ]
}

// ─── Cambios en rutas de flujo entre escenario base y comparado ───────────────

function construirCambiosRutas(resultados: EscenarioMetricas[]): CambioRutaFlujo[] {
  if (resultados.length < 2) return []
  const base = resultados[0]
  const ordenados = [...resultados].sort(
    (a, b) => b.laminaEscurrida_mm - a.laminaEscurrida_mm,
  )
  const mayor = ordenados[0]
  const menor = ordenados[ordenados.length - 1]
  const comparado = mayor.escenario.id === base.escenario.id ? menor : mayor

  const deltaQ = comparado.laminaEscurrida_mm - base.laminaEscurrida_mm
  const cambios: CambioRutaFlujo[] = []

  if (deltaQ > 10) {
    cambios.push(
      {
        id: 'ruta-01',
        nombre: 'Surco derivador lateral Norte (R-04)',
        sector: 'Ladera Norte → Cauce Principal',
        longitud_m: 185,
        estado: 'aparece',
        escenarioBase: base.escenario.nombre,
        escenarioComparado: comparado.escenario.nombre,
        detalle:
          'Se activa al superarse la abstracción inicial y saturarse los primeros 15 cm del perfil.',
      },
      {
        id: 'ruta-02',
        nombre: 'Dren de desborde hacia Bajío Sur (R-07)',
        sector: 'Ladera Sur → Bajío / Depresión',
        longitud_m: 240,
        estado: 'aparece',
        escenarioBase: base.escenario.nombre,
        escenarioComparado: comparado.escenario.nombre,
        detalle:
          'Conexión nueva por rebase de micro-depresiones intermedias del DEM.',
      },
      {
        id: 'ruta-03',
        nombre: 'Cauce colector central (R-01)',
        sector: 'Cabecera → Salida de parcela',
        longitud_m: 410,
        estado: 'intensifica',
        escenarioBase: base.escenario.nombre,
        escenarioComparado: comparado.escenario.nombre,
        detalle: `Aumenta su caudal pico estimado de ${base.caudalPico_m3s.toFixed(3)} a ${comparado.caudalPico_m3s.toFixed(3)} m³/s.`,
      },
    )
  } else if (deltaQ < -10) {
    cambios.push(
      {
        id: 'ruta-04',
        nombre: 'Surco derivador lateral Norte (R-04)',
        sector: 'Ladera Norte → Cauce Principal',
        longitud_m: 185,
        estado: 'desaparece',
        escenarioBase: base.escenario.nombre,
        escenarioComparado: comparado.escenario.nombre,
        detalle:
          'La infiltración absorbe la lámina antes de generar flujo concentrado continuo.',
      },
      {
        id: 'ruta-05',
        nombre: 'Dren de desborde hacia Bajío Sur (R-07)',
        sector: 'Ladera Sur → Bajío / Depresión',
        longitud_m: 240,
        estado: 'desaparece',
        escenarioBase: base.escenario.nombre,
        escenarioComparado: comparado.escenario.nombre,
        detalle:
          'Sin conectividad superficial entre cabeceras y la zona baja en el escenario menor.',
      },
    )
  } else {
    cambios.push({
      id: 'ruta-06',
      nombre: 'Cauce colector central (R-01)',
      sector: 'Cabecera → Salida de parcela',
      longitud_m: 410,
      estado: 'intensifica',
      escenarioBase: base.escenario.nombre,
      escenarioComparado: comparado.escenario.nombre,
      detalle:
        'Se mantiene la misma red principal con variaciones menores en velocidad de flujo.',
    })
  }

  if (resultados.some((r) => r.laminaEscurrida_mm >= 40)) {
    cambios.push({
      id: 'ruta-07',
      nombre: 'Escurrimiento laminar en cabecera oeste (R-09)',
      sector: 'Cabecera → Ladera Sur',
      longitud_m: 130,
      estado: 'aparece',
      escenarioBase: base.escenario.nombre,
      escenarioComparado: mayor.escenario.nombre,
      detalle:
        'Riesgo potencial de erosión en surcos cuando la lámina escurrida supera 40 mm.',
    })
  }

  return cambios
}

// ─── Historial de simulaciones (RF-09.8, fechas relativas a new Date()) ────────

function buildSimulacionesHistorial(): SimulacionHistorial[] {
  const templates: {
    id: string
    daysAgo: number
    hoursAgo: number
    parcelaId: string
    escenarioNombre: string
    precipitacion_mm: number
    duracion_h: number
    intensidad_mmh: number
    metodo: 'SCS-CN' | 'Racional'
    usuario: string
  }[] = [
    {
      id: 'sim-001', daysAgo: 1, hoursAgo: 4, parcelaId: 'par-001',
      escenarioNombre: 'Tormenta de diseño Tr 10 años', precipitacion_mm: 95, duracion_h: 3.5,
      intensidad_mmh: 27.1, metodo: 'SCS-CN', usuario: 'Ing. García',
    },
    {
      id: 'sim-002', daysAgo: 3, hoursAgo: 6, parcelaId: 'par-001',
      escenarioNombre: 'Lluvia Media (60 mm)', precipitacion_mm: 60, duracion_h: 3.0,
      intensidad_mmh: 20.0, metodo: 'SCS-CN', usuario: 'M.C. Hernández',
    },
    {
      id: 'sim-003', daysAgo: 6, hoursAgo: 2, parcelaId: 'par-002',
      escenarioNombre: 'Evento pico sept–oct (110 mm)', precipitacion_mm: 110, duracion_h: 4.0,
      intensidad_mmh: 27.5, metodo: 'Racional', usuario: 'Ing. López',
    },
    {
      id: 'sim-004', daysAgo: 11, hoursAgo: 8, parcelaId: 'par-004',
      escenarioNombre: 'Tormenta costera intensa (145 mm)', precipitacion_mm: 145, duracion_h: 4.5,
      intensidad_mmh: 32.2, metodo: 'SCS-CN', usuario: 'Ing. García',
    },
    {
      id: 'sim-005', daysAgo: 17, hoursAgo: 5, parcelaId: 'par-003',
      escenarioNombre: 'Lluvia persistente Los Altos (78 mm)', precipitacion_mm: 78, duracion_h: 5.0,
      intensidad_mmh: 15.6, metodo: 'SCS-CN', usuario: 'Téc. Morales',
    },
    {
      id: 'sim-006', daysAgo: 26, hoursAgo: 3, parcelaId: 'par-001',
      escenarioNombre: 'Lluvia Baja de control (20 mm)', precipitacion_mm: 20, duracion_h: 2.0,
      intensidad_mmh: 10.0, metodo: 'Racional', usuario: 'M.C. Hernández',
    },
    {
      id: 'sim-007', daysAgo: 38, hoursAgo: 7, parcelaId: 'par-002',
      escenarioNombre: 'Chubasco convectivo (48 mm)', precipitacion_mm: 48, duracion_h: 2.0,
      intensidad_mmh: 24.0, metodo: 'SCS-CN', usuario: 'Ing. López',
    },
    {
      id: 'sim-008', daysAgo: 52, hoursAgo: 1, parcelaId: 'par-004',
      escenarioNombre: 'Lluvia Alta (120 mm)', precipitacion_mm: 120, duracion_h: 4.0,
      intensidad_mmh: 30.0, metodo: 'Racional', usuario: 'Téc. Morales',
    },
  ]

  return templates.map((t) => {
    const parcela =
      MOCK_PARCELAS_COMPARISON.find((p) => p.id === t.parcelaId) ??
      MOCK_PARCELAS_COMPARISON[0]
    const evalRes = evaluarEscenarioEnParcela(
      {
        id: `esc-${t.id}`,
        nombre: t.escenarioNombre,
        descripcion: `Simulación histórica (${t.metodo})`,
        tipo: 'intensidad',
        etiqueta: `${t.precipitacion_mm} mm`,
        precipitacion_mm: t.precipitacion_mm,
        duracion_h: t.duracion_h,
        intensidad_mmh: t.intensidad_mmh,
        metodo: t.metodo,
        fuente: 'estimado',
      },
      parcela,
    )

    return {
      id: t.id,
      fecha: relativeIso(t.daysAgo, t.hoursAgo),
      parcelaId: parcela.id,
      parcelaNombre: parcela.nombre,
      escenarioId: `esc-${t.id}`,
      escenarioNombre: t.escenarioNombre,
      precipitacion_mm: t.precipitacion_mm,
      duracion_h: t.duracion_h,
      intensidad_mmh: t.intensidad_mmh,
      metodo: t.metodo,
      usuario: t.usuario,
      laminaEscurrida_mm: evalRes.laminaEscurrida_mm,
      volumenEscurrido_m3: evalRes.volumenEscurrido_m3,
      fuente: 'estimado',
    }
  })
}

const SIMULACIONES_DB: SimulacionHistorial[] = buildSimulacionesHistorial()

// ─── Funciones async del servicio ─────────────────────────────────────────────

export async function getParcelasComparison(): Promise<ParcelaComparison[]> {
  await delay(250)
  return [...MOCK_PARCELAS_COMPARISON]
}

export async function getEscenariosPorTipo(
  tipo: TipoComparacion,
): Promise<EscenarioLluvia[]> {
  await delay(300)
  return buildEscenariosPorTipo(tipo)
}

export async function getComparativa(
  parcelaId: string,
  escenarios: EscenarioLluvia[],
): Promise<ComparativaResponse> {
  await delay(400)
  const parcela =
    MOCK_PARCELAS_COMPARISON.find((p) => p.id === parcelaId) ??
    MOCK_PARCELAS_COMPARISON[0]

  const resultados = escenarios.map((esc) => evaluarEscenarioEnParcela(esc, parcela))
  const cambiosRutas = construirCambiosRutas(resultados)

  return {
    parcela,
    resultados,
    cambiosRutas,
  }
}

export async function getSimulacionesHistorial(): Promise<SimulacionHistorial[]> {
  await delay(400)
  return [...SIMULACIONES_DB]
}

// ─── Mock service – Reports (RF-10) ───────────────────────────────────────────
// Preparado para reemplazar en producción por:
//   const res = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/reports`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(config),
//   })
//   const blob = await res.blob()
// sin modificar los componentes que consumen estos hooks.

import {
  MOCK_PARCELAS_COMPARISON,
  getEscenariosPorTipo,
} from '@/features/comparison/services/comparisonService'
import { evaluarEscenarioEnParcela } from '@/features/comparison/lib/hydrology'
import { getRainfallHistory } from '@/features/rainfall/services/rainfallService'
import { formatDate } from '@/shared/lib/utils'
import { getDefaultReportDateRange } from '../lib/reportCatalog'
import type {
  ClasePendienteRow,
  ConfigReporte,
  Reporte,
  ReportPreviewData,
  ZonaSusceptibilidadRow,
} from '../types'

const delay = (ms = 400) => new Promise<void>((r) => setTimeout(r, ms))

function relativeIso(daysAgo: number, hoursAgo = 0): string {
  return new Date(Date.now() - (daysAgo * 24 + hoursAgo) * 3600 * 1000).toISOString()
}

function buildInitialReportes(): Reporte[] {
  const { fechaInicio, fechaFin } = getDefaultReportDateRange()
  const periodoDefault = `${formatDate(fechaInicio)} – ${formatDate(fechaFin)}`

  return [
    {
      id: 'rep-001',
      titulo: 'Reporte Completo · Parcela Norte – Maíz',
      tipo: 'completo',
      parcelaId: 'par-001',
      parcelaNombre: 'Parcela Norte – Maíz',
      fechaGeneracion: relativeIso(0, 3),
      periodo: periodoDefault,
      formato: 'pdf',
      estado: 'listo',
      tamano_kb: 1420,
      configSnapshot: {
        tipo: 'completo',
        titulo: 'Reporte Completo · Parcela Norte – Maíz',
        parcelaId: 'par-001',
        fechaInicio,
        fechaFin,
        escenariosIds: ['int-baja', 'int-media', 'int-alta'],
        secciones: {
          incluirMapas: true,
          incluirGraficas: true,
          incluirEstadisticas: true,
          incluirTablas: true,
        },
        observaciones: 'Evaluación integral previa al ciclo agrícola Primavera–Verano.',
        formato: 'pdf',
      },
    },
    {
      id: 'rep-002',
      titulo: 'Volumen de Escurrimiento SCS-CN · Parcela Costa',
      tipo: 'escurrimiento',
      parcelaId: 'par-004',
      parcelaNombre: 'Parcela Costa – Pastizal',
      fechaGeneracion: relativeIso(2, 5),
      periodo: periodoDefault,
      formato: 'excel',
      estado: 'listo',
      tamano_kb: 384,
      configSnapshot: {
        tipo: 'escurrimiento',
        titulo: 'Volumen de Escurrimiento SCS-CN · Parcela Costa',
        parcelaId: 'par-004',
        fechaInicio,
        fechaFin,
        escenariosIds: ['int-media', 'int-alta', 'int-extrema'],
        secciones: {
          incluirMapas: false,
          incluirGraficas: true,
          incluirEstadisticas: true,
          incluirTablas: true,
        },
        formato: 'excel',
      },
    },
    {
      id: 'rep-003',
      titulo: 'Análisis de Precipitación · Parcela Los Altos – Café',
      tipo: 'precipitacion',
      parcelaId: 'par-003',
      parcelaNombre: 'Parcela Los Altos – Café',
      fechaGeneracion: relativeIso(6, 2),
      periodo: periodoDefault,
      formato: 'pdf',
      estado: 'listo',
      tamano_kb: 890,
      configSnapshot: {
        tipo: 'precipitacion',
        titulo: 'Análisis de Precipitación · Parcela Los Altos – Café',
        parcelaId: 'par-003',
        fechaInicio,
        fechaFin,
        escenariosIds: ['int-baja', 'int-media'],
        secciones: {
          incluirMapas: true,
          incluirGraficas: true,
          incluirEstadisticas: true,
          incluirTablas: true,
        },
        formato: 'pdf',
      },
    },
    {
      id: 'rep-004',
      titulo: 'Susceptibilidad a Inundación y Erosión · Parcela Sur',
      tipo: 'susceptibilidad',
      parcelaId: 'par-002',
      parcelaNombre: 'Parcela Sur – Frijol',
      fechaGeneracion: relativeIso(14, 7),
      periodo: periodoDefault,
      formato: 'excel',
      estado: 'listo',
      tamano_kb: 245,
      configSnapshot: {
        tipo: 'susceptibilidad',
        titulo: 'Susceptibilidad a Inundación y Erosión · Parcela Sur',
        parcelaId: 'par-002',
        fechaInicio,
        fechaFin,
        escenariosIds: ['int-media', 'int-alta'],
        secciones: {
          incluirMapas: true,
          incluirGraficas: false,
          incluirEstadisticas: true,
          incluirTablas: true,
        },
        formato: 'excel',
      },
    },
  ]
}

let REPORTES_DB: Reporte[] = buildInitialReportes()

// ─── Construcción de datos para la vista previa y exportación ─────────────────

function buildTopografiaParaParcela(parcelaId: string, areaHa: number, pendienteMedia: number) {
  const baseElevationByParcel: Record<string, number> = {
    'par-001': 580,
    'par-002': 530,
    'par-003': 2110,
    'par-004': 145,
  }
  const cotaMin = baseElevationByParcel[parcelaId] ?? 550
  const desnivel = Math.round(areaHa * pendienteMedia * 0.75 + 12)
  const cotaMax = cotaMin + desnivel
  const cotaMedia = Math.round((cotaMin + cotaMax) / 2)
  const pendienteMax = Number((pendienteMedia * 2.6 + 1.8).toFixed(1))

  const distrib =
    pendienteMedia > 6
      ? [0.1, 0.22, 0.38, 0.22, 0.08]
      : pendienteMedia < 2.5
        ? [0.42, 0.34, 0.16, 0.06, 0.02]
        : [0.22, 0.36, 0.26, 0.12, 0.04]

  const definiciones = [
    { clase: 'Plana a casi plana', rango_pct: '0 – 2 %', clasificacion: 'Sin limitación; riesgo de encharcamiento' },
    { clase: 'Suavemente inclinada', rango_pct: '2 – 5 %', clasificacion: 'Apta para mecanización agrícola' },
    { clase: 'Moderadamente inclinada', rango_pct: '5 – 10 %', clasificacion: 'Requiere surcos en contorno' },
    { clase: 'Fuertemente inclinada', rango_pct: '10 – 15 %', clasificacion: 'Requiere terrazas y cobertura vegetal' },
    { clase: 'Escarpada', rango_pct: '> 15 %', clasificacion: 'Uso restringido / conservación forestal' },
  ]

  const clasesPendiente: ClasePendienteRow[] = definiciones.map((d, i) => ({
    ...d,
    area_ha: Number((areaHa * distrib[i]).toFixed(2)),
    porcentaje_pct: Number((distrib[i] * 100).toFixed(1)),
  }))

  return {
    cotaMin_m: cotaMin,
    cotaMax_m: cotaMax,
    cotaMedia_m: cotaMedia,
    desnivel_m: desnivel,
    pendienteMedia_pct: pendienteMedia,
    pendienteMax_pct: pendienteMax,
    resolucionDem_m: 5,
    clasesPendiente,
  }
}

function buildSusceptibilidadParaParcela(
  areaHa: number,
  pendienteMedia: number,
  maxQ_mm: number,
): ZonaSusceptibilidadRow[] {
  const altoInund = maxQ_mm >= 30 || pendienteMedia < 2.5
  const altoEros = pendienteMedia >= 5 || maxQ_mm >= 45

  const rows: {
    zona: string
    pct: number
    riesgoInundacion: 'Alto' | 'Medio' | 'Bajo'
    riesgoErosion: 'Alto' | 'Medio' | 'Bajo'
    recomendacion: string
  }[] = [
    {
      zona: 'Bajío / Depresión Sur',
      pct: 0.24,
      riesgoInundacion: altoInund ? 'Alto' : 'Medio',
      riesgoErosion: 'Bajo',
      recomendacion: 'Habilitar dren superficial perimetral y zanjas de desagüe controlado.',
    },
    {
      zona: 'Cauce Principal',
      pct: 0.18,
      riesgoInundacion: 'Alto',
      riesgoErosion: altoEros ? 'Alto' : 'Medio',
      recomendacion: 'Instalar presas filtrantes de piedra acomodada y barreras vivas.',
    },
    {
      zona: 'Ladera Norte',
      pct: 0.22,
      riesgoInundacion: 'Bajo',
      riesgoErosion: altoEros ? 'Alto' : 'Medio',
      recomendacion: 'Mantener cobertura vegetal mínima del 70% y labranza en contorno.',
    },
    {
      zona: 'Ladera Sur',
      pct: 0.2,
      riesgoInundacion: 'Medio',
      riesgoErosion: 'Medio',
      recomendacion: 'Establecer bordos a nivel cada 25–30 m para reducir velocidad de flujo.',
    },
    {
      zona: 'Cabecera / Parte Alta',
      pct: 0.16,
      riesgoInundacion: 'Bajo',
      riesgoErosion: pendienteMedia >= 6 ? 'Alto' : 'Bajo',
      recomendacion: 'Fomentar infiltración con zanjas trinchera y conservación de hojarasca.',
    },
  ]

  return rows.map((r) => ({
    zona: r.zona,
    riesgoInundacion: r.riesgoInundacion,
    riesgoErosion: r.riesgoErosion,
    area_ha: Number((areaHa * r.pct).toFixed(2)),
    porcentaje_pct: Number((r.pct * 100).toFixed(1)),
    recomendacion: r.recomendacion,
  }))
}

export async function getReportPreviewData(
  config: Pick<ConfigReporte, 'parcelaId' | 'fechaInicio' | 'fechaFin' | 'escenariosIds'>,
): Promise<ReportPreviewData> {
  await delay(300)

  const parcela =
    MOCK_PARCELAS_COMPARISON.find((p) => p.id === config.parcelaId) ??
    MOCK_PARCELAS_COMPARISON[0]

  const escenariosDisponibles = await getEscenariosPorTipo('intensidad')
  const elegidos = escenariosDisponibles.filter((e) =>
    config.escenariosIds.includes(e.id),
  )
  const escenariosActivos =
    elegidos.length > 0 ? elegidos : escenariosDisponibles.slice(0, 3)

  const escenariosEvaluados = escenariosActivos.map((esc) =>
    evaluarEscenarioEnParcela(esc, parcela),
  )

  const rainfall = await getRainfallHistory({
    parcelaId: undefined, // Red de estaciones cercana a la parcela para resumen regional completo
    desde: config.fechaInicio,
    hasta: config.fechaFin,
    agrupacion: 'mes',
  })

  const maxQ =
    escenariosEvaluados.length > 0
      ? Math.max(...escenariosEvaluados.map((r) => r.laminaEscurrida_mm))
      : 0

  return {
    parcela,
    escenariosDisponibles,
    escenariosEvaluados,
    lluviaKpis: rainfall.kpis,
    lluviaSeries: rainfall.series,
    lluviaEventos: rainfall.eventos,
    topografia: buildTopografiaParaParcela(
      parcela.id,
      parcela.area_ha,
      parcela.pendiente_pct,
    ),
    susceptibilidad: buildSusceptibilidadParaParcela(
      parcela.area_ha,
      parcela.pendiente_pct,
      maxQ,
    ),
  }
}

export async function getReportes(): Promise<Reporte[]> {
  await delay(300)
  // Futuro backend: return apiClient.get<Reporte[]>('/api/v1/reports')
  return [...REPORTES_DB]
}

export async function generarReporte(
  config: ConfigReporte,
  tamanoKb?: number,
): Promise<Reporte> {
  await delay(350)
  // Futuro backend FastAPI:
  // const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/reports`, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify(config),
  // })
  // if (!response.ok) throw new Error('Error al generar reporte')
  // const blob = await response.blob()

  const parcela =
    MOCK_PARCELAS_COMPARISON.find((p) => p.id === config.parcelaId) ??
    MOCK_PARCELAS_COMPARISON[0]

  const nuevo: Reporte = {
    id: `rep-${Date.now()}`,
    titulo: config.titulo,
    tipo: config.tipo,
    parcelaId: parcela.id,
    parcelaNombre: parcela.nombre,
    fechaGeneracion: new Date().toISOString(),
    periodo: `${formatDate(config.fechaInicio)} – ${formatDate(config.fechaFin)}`,
    formato: config.formato,
    estado: 'listo',
    tamano_kb: tamanoKb ?? (config.formato === 'pdf' ? 980 : 320),
    configSnapshot: { ...config },
  }

  REPORTES_DB = [nuevo, ...REPORTES_DB]
  return nuevo
}

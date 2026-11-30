// ─── Util puro de cálculos hidrológicos (SCS-CN y Método Racional) ─────────────
import type {
  EscenarioLluvia,
  EscenarioMetricas,
  ParcelaComparison,
  SerieHidrologicaPoint,
  ZonaAcumulacion,
} from '../types'

export const SCENARIO_COLORS = ['#0369A1', '#166534', '#D97706', '#B91C1C'] as const

export interface ScsCnInput {
  precipitacion_mm: number
  duracion_h: number
  intensidad_mmh: number
  cn: number
  area_ha: number
  pendiente_pct: number
}

export interface ScsCnOutput {
  S_mm: number
  Ia_mm: number
  laminaEscurrida_mm: number
  volumenEscurrido_m3: number
  infiltrado_mm: number
  volumenInfiltrado_m3: number
  caudalPico_m3s: number
  coeficienteEscurrimiento: number
  areaAcumulacion_ha: number
  rutasFlujo: number
}

/**
 * Calcula retención potencial máxima S (mm) según SCS-CN:
 * S = 25400 / CN - 254
 */
export function calcularRetencionS(cn: number): number {
  const safeCn = Math.max(30, Math.min(98, cn))
  return 25400 / safeCn - 254
}

/**
 * Calcula abstracción inicial Ia (mm):
 * Ia = 0.2 * S
 */
export function calcularAbstraccionIa(S_mm: number): number {
  return 0.2 * S_mm
}

/**
 * Calcula lámina escurrida Q (mm) según SCS-CN:
 * Q = (P - Ia)^2 / (P - Ia + S) si P > Ia; 0 en caso contrario.
 */
export function calcularLaminaEscurridaQ(P_mm: number, S_mm: number, Ia_mm: number): number {
  if (P_mm <= Ia_mm || P_mm <= 0) return 0
  const efectivo = P_mm - Ia_mm
  return (efectivo * efectivo) / (efectivo + S_mm)
}

/**
 * Calcula caudal pico Qp (m³/s) con el método racional:
 * Qp = (C * I * A) / 360   (A en ha, I en mm/h)
 */
export function calcularCaudalPicoQp(C: number, I_mmh: number, A_ha: number): number {
  if (C <= 0 || I_mmh <= 0 || A_ha <= 0) return 0
  return (C * I_mmh * A_ha) / 360
}

/**
 * Cálculo hidrológico integral coherente con SCS-CN y Racional.
 */
export function calcularEscurrimientoSCSCN(input: ScsCnInput): ScsCnOutput {
  const { precipitacion_mm: P, intensidad_mmh: I, cn, area_ha, pendiente_pct } = input
  const area_m2 = area_ha * 10000

  const S_mm = calcularRetencionS(cn)
  const Ia_mm = calcularAbstraccionIa(S_mm)
  const Q = calcularLaminaEscurridaQ(P, S_mm, Ia_mm)
  const infiltrado_mm = Math.max(0, P - Q)

  const volumenEscurrido_m3 = (Q / 1000) * area_m2
  const volumenInfiltrado_m3 = (infiltrado_mm / 1000) * area_m2

  // Coeficiente de escurrimiento C coherente con la razón Q / P
  const C = P > 0 && Q > 0 ? Math.min(0.95, Math.max(0.02, Q / P)) : 0
  const caudalPico_m3s = calcularCaudalPicoQp(C, I, area_ha)

  // Área de acumulación (ha): mayor con lámina Q alta y menor pendiente
  const factorPendiente = Math.max(0.55, Math.min(1.25, 1.15 - pendiente_pct * 0.06))
  const fraccionAcum =
    Q <= 0 ? 0.01 : Math.min(0.45, (0.04 + (Q / (Q + 45)) * 0.36) * factorPendiente)
  const areaAcumulacion_ha = area_ha * fraccionAcum

  // Nº estimado de rutas de flujo activas
  const rutasFlujo =
    Q <= 0 ? 1 : Math.max(2, Math.round(2 + (Q / 16) * (1 + area_ha / 20)))

  return {
    S_mm: round(S_mm, 2),
    Ia_mm: round(Ia_mm, 2),
    laminaEscurrida_mm: round(Q, 2),
    volumenEscurrido_m3: round(volumenEscurrido_m3, 1),
    infiltrado_mm: round(infiltrado_mm, 2),
    volumenInfiltrado_m3: round(volumenInfiltrado_m3, 1),
    caudalPico_m3s: round(caudalPico_m3s, 3),
    coeficienteEscurrimiento: round(C, 3),
    areaAcumulacion_ha: round(areaAcumulacion_ha, 2),
    rutasFlujo,
  }
}

/**
 * Genera una serie temporal discreta (hietograma + hidrograma) coherente
 * con la lámina total P y el escurrimiento acumulado SCS-CN.
 */
export function generarSerieHidrologica(
  precipitacion_mm: number,
  duracion_h: number,
  cn: number,
  area_ha: number,
): SerieHidrologicaPoint[] {
  const S_mm = calcularRetencionS(cn)
  const Ia_mm = calcularAbstraccionIa(S_mm)
  const paso_h = 0.5
  const pasosLluvia = Math.max(4, Math.round(duracion_h / paso_h))
  const pasosRecesion = 4
  const totalPasos = pasosLluvia + pasosRecesion

  // Distribución triangular / bloque alterno para el hietograma
  const pesosRaw: number[] = []
  const picoIdx = Math.floor(pasosLluvia * 0.45)
  for (let i = 0; i < pasosLluvia; i++) {
    const dist = Math.abs(i - picoIdx)
    pesosRaw.push(Math.max(0.2, 1 - dist / (pasosLluvia * 0.65)))
  }
  const sumaPesos = pesosRaw.reduce((a, b) => a + b, 0)

  let pAcum = 0
  let qAcumPrev = 0
  const puntos: SerieHidrologicaPoint[] = []

  for (let i = 0; i <= totalPasos; i++) {
    const tiempo_h = round(i * paso_h, 1)
    const pInc =
      i === 0 || i > pasosLluvia ? 0 : (precipitacion_mm * pesosRaw[i - 1]) / sumaPesos
    pAcum += pInc

    const qAcum = calcularLaminaEscurridaQ(pAcum, S_mm, Ia_mm)
    // Retardo leve de escurrimiento en recesión para suavizar hidrograma
    const qIncDirecto = Math.max(0, qAcum - qAcumPrev)
    qAcumPrev = qAcum

    const escurrimiento_mm =
      i > pasosLluvia
        ? round(
            Math.max(
              0,
              (puntos[i - 1]?.escurrimiento_mm ?? 0) * 0.42,
            ),
            2,
          )
        : round(qIncDirecto, 2)

    // Caudal medio en el intervalo de paso_h: (mm / 1000) * area_m2 / (paso_h * 3600)
    const caudal_m3s = round(
      ((escurrimiento_mm / 1000) * (area_ha * 10000)) / (paso_h * 3600),
      3,
    )

    puntos.push({
      tiempo_h,
      etiqueta: `${tiempo_h.toFixed(1)} h`,
      precipitacion_mm: round(pInc, 2),
      escurrimiento_mm,
      caudal_m3s,
    })
  }

  return puntos
}

/**
 * Distribuye el área total de acumulación en 5 zonas fisiográficas de la parcela.
 */
export function distribuirZonasAcumulacion(areaAcumulacion_ha: number): ZonaAcumulacion[] {
  const pesos = [
    { zona: 'Cabecera', pct: 0.1 },
    { zona: 'Ladera Norte', pct: 0.16 },
    { zona: 'Ladera Sur', pct: 0.18 },
    { zona: 'Cauce Principal', pct: 0.24 },
    { zona: 'Bajío / Depresión', pct: 0.32 },
  ]
  return pesos.map((w) => ({
    zona: w.zona,
    area_ha: round(areaAcumulacion_ha * w.pct, 2),
  }))
}

/**
 * Evalúa un escenario completo para una parcela dada.
 */
export function evaluarEscenarioEnParcela(
  escenario: EscenarioLluvia,
  parcela: ParcelaComparison,
): EscenarioMetricas {
  const base = calcularEscurrimientoSCSCN({
    precipitacion_mm: escenario.precipitacion_mm,
    duracion_h: escenario.duracion_h,
    intensidad_mmh: escenario.intensidad_mmh,
    cn: parcela.cn,
    area_ha: parcela.area_ha,
    pendiente_pct: parcela.pendiente_pct,
  })

  return {
    escenario,
    ...base,
    serieTemporal: generarSerieHidrologica(
      escenario.precipitacion_mm,
      escenario.duracion_h,
      parcela.cn,
      parcela.area_ha,
    ),
    zonasAcumulacion: distribuirZonasAcumulacion(base.areaAcumulacion_ha),
  }
}

/**
 * Calcula diferencia porcentual contra un valor base.
 */
export function calcularDiferenciaPct(valor: number, base: number): number | null {
  if (base === 0) return valor === 0 ? 0 : null
  return round(((valor - base) / base) * 100, 1)
}

function round(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals)
  return Math.round(val * factor) / factor
}

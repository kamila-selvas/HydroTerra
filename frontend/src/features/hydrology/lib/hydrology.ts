// ─── Motor puro de cálculo hidrológico (SCS-CN y Método Racional) ─────────────
import type { Parcel } from '@/shared/types/domain.types';
import type {
  MetodoSimulacion,
  SimulationCalculationOutput,
  SimulationParams,
  SimulationTimePoint,
} from '../types';

function round(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Retención potencial máxima del suelo S (mm) según el método SCS-CN:
 * S = 25400 / CN - 254
 */
export function calcularRetencionS(cn: number): number {
  const safeCn = Math.max(30, Math.min(100, cn));
  return 25400 / safeCn - 254;
}

/**
 * Abstracción inicial Ia (mm):
 * Ia = 0.2 * S
 */
export function calcularAbstraccionIa(S_mm: number): number {
  return 0.2 * S_mm;
}

/**
 * Lámina de escurrimiento directo Q (mm) por método SCS-CN:
 * Q = (P - Ia)^2 / (P - Ia + S) si P > Ia; 0 en caso contrario.
 */
export function calcularLaminaEscurridaSCSCN(
  precipitacion_mm: number,
  S_mm: number,
  Ia_mm: number,
): number {
  if (precipitacion_mm <= 0 || precipitacion_mm <= Ia_mm) return 0;
  const efectivo = precipitacion_mm - Ia_mm;
  const denom = efectivo + S_mm;
  if (denom <= 0) return precipitacion_mm;
  return (efectivo * efectivo) / denom;
}

/**
 * Volumen (m³) a partir de una lámina (mm) y el área de la parcela (ha):
 * volumen (m³) = (lamina_mm / 1000) * (area_ha * 10000)
 */
export function calcularVolumenM3(lamina_mm: number, area_ha: number): number {
  if (lamina_mm <= 0 || area_ha <= 0) return 0;
  const area_m2 = area_ha * 10000;
  return (lamina_mm / 1000) * area_m2;
}

/**
 * Caudal pico Qp (m³/s) mediante la fórmula racional:
 * Qp = (C * I * A) / 360  (A en ha, I en mm/h)
 */
export function calcularCaudalPicoQp(
  coeficienteC: number,
  intensidad_mmh: number,
  area_ha: number,
): number {
  if (coeficienteC <= 0 || intensidad_mmh <= 0 || area_ha <= 0) return 0;
  return (coeficienteC * intensidad_mmh * area_ha) / 360;
}

/**
 * Genera el hietograma de precipitación y el hidrograma de escurrimiento/caudal
 * de forma coherente con el método seleccionado, la duración y el caudal pico Qp.
 */
export function generarSerieHietogramaHidrograma(
  params: SimulationParams,
  S_mm: number,
  Ia_mm: number,
  caudalPico_m3s: number,
): SimulationTimePoint[] {
  const { metodo, precipitacion_mm, duracion_h, coeficienteC } = params;

  // Paso temporal adaptativo para mantener entre 8 y 24 barras legibles en Recharts
  const pasosLluvia = Math.max(6, Math.min(20, Math.round(duracion_h * 2)));
  const paso_h = duracion_h / pasosLluvia;
  const pasosRecesion = Math.max(4, Math.min(6, Math.ceil(pasosLluvia * 0.45)));
  const totalPasos = pasosLluvia + pasosRecesion;

  // Perfil de tormenta tipo bloque alterno (pico cercano al 40% de la duración)
  const picoIdx = Math.max(1, Math.floor(pasosLluvia * 0.4));
  const pesosRaw: number[] = [];
  for (let i = 0; i < pasosLluvia; i++) {
    const dist = Math.abs(i - picoIdx);
    const weight = Math.max(0.18, 1 - dist / (pasosLluvia * 0.65));
    pesosRaw.push(weight);
  }
  const sumaPesos = pesosRaw.reduce((acc, w) => acc + w, 0);

  let pAcum = 0;
  let qAcumPrev = 0;
  const escurrimientosBrutos: number[] = [];
  const precipitaciones: number[] = [];
  const infiltraciones: number[] = [];

  for (let i = 0; i <= totalPasos; i++) {
    const pInc =
      i === 0 || i > pasosLluvia ? 0 : (precipitacion_mm * pesosRaw[i - 1]) / sumaPesos;
    pAcum += pInc;

    let qInc = 0;
    if (i === 0) {
      qInc = 0;
    } else if (i <= pasosLluvia) {
      if (metodo === 'SCS-CN') {
        const qAcum = calcularLaminaEscurridaSCSCN(pAcum, S_mm, Ia_mm);
        qInc = Math.max(0, qAcum - qAcumPrev);
        qAcumPrev = qAcum;
      } else {
        qInc = Math.max(0, Math.min(pInc, coeficienteC * pInc));
      }
    } else {
      const prev = escurrimientosBrutos[i - 1] ?? 0;
      qInc = prev * 0.46;
    }

    const infInc = i === 0 || i > pasosLluvia ? 0 : Math.max(0, pInc - qInc);

    precipitaciones.push(pInc);
    infiltraciones.push(infInc);
    escurrimientosBrutos.push(qInc);
  }

  // Suavizado ligero del hidrograma para reflejar el tránsito en ladera (retardo 1 paso)
  const caudalForma: number[] = escurrimientosBrutos.map((q, idx) => {
    if (idx === 0) return 0;
    const prev = escurrimientosBrutos[idx - 1] ?? 0;
    return 0.65 * q + 0.35 * prev;
  });

  const maxForma = Math.max(...caudalForma, 0);

  return Array.from({ length: totalPasos + 1 }, (_, i) => {
    const tiempo_h = round(i * paso_h, 2);
    const caudalEsc =
      maxForma > 0 && caudalPico_m3s > 0 ? (caudalForma[i] / maxForma) * caudalPico_m3s : 0;

    return {
      tiempo_h,
      etiqueta: `${tiempo_h.toFixed(tiempo_h >= 10 ? 0 : 1)} h`,
      precipitacion_mm: round(precipitaciones[i], 2),
      infiltracion_mm: round(infiltraciones[i], 2),
      escurrimiento_mm: round(escurrimientosBrutos[i], 2),
      caudal_m3s: round(caudalEsc, 3),
    };
  });
}

/**
 * Ejecuta el cálculo hidrológico completo para el método SCS-CN o Método Racional.
 */
export function calcularSimulacionHidrologica(
  params: SimulationParams,
): SimulationCalculationOutput {
  const { metodo, precipitacion_mm: P, intensidad_mmh: I, cn, coeficienteC: C, area_ha } = params;

  const S_mm = calcularRetencionS(cn);
  const Ia_mm = calcularAbstraccionIa(S_mm);

  const Q_mm =
    metodo === 'SCS-CN'
      ? calcularLaminaEscurridaSCSCN(P, S_mm, Ia_mm)
      : Math.max(0, Math.min(P, C * P));

  const infiltrado_mm = Math.max(0, P - Q_mm);
  const volumenEscurrido_m3 = calcularVolumenM3(Q_mm, area_ha);
  const volumenInfiltrado_m3 = calcularVolumenM3(infiltrado_mm, area_ha);
  const caudalPico_m3s = calcularCaudalPicoQp(C, I, area_ha);

  const porcentajeEscurrimiento = P > 0 ? (Q_mm / P) * 100 : 0;
  const porcentajeInfiltracion = P > 0 ? (infiltrado_mm / P) * 100 : 0;

  const serieTemporal = generarSerieHietogramaHidrograma(params, S_mm, Ia_mm, caudalPico_m3s);

  return {
    S_mm: round(S_mm, 2),
    Ia_mm: round(Ia_mm, 2),
    laminaEscurrida_mm: round(Q_mm, 2),
    volumenEscurrido_m3: round(volumenEscurrido_m3, 1),
    infiltrado_mm: round(infiltrado_mm, 2),
    volumenInfiltrado_m3: round(volumenInfiltrado_m3, 1),
    caudalPico_m3s: round(caudalPico_m3s, 3),
    porcentajeEscurrimiento: round(porcentajeEscurrimiento, 1),
    porcentajeInfiltracion: round(porcentajeInfiltracion, 1),
    serieTemporal,
  };
}

/**
 * Deriva valores sugeridos de CN y coeficiente de escorrentía C a partir
 * de la textura de suelo y cobertura vegetal de la parcela activa de Dev 1.
 */
export function sugerirParametrosParcela(parcel: Parcel): { cn: number; coeficienteC: number } {
  const cnByTexture: Record<Parcel['agronomy']['texture'], number> = {
    arcilloso: 82,
    limoso: 76,
    franco: 72,
    arenoso: 66,
  };
  const cByTexture: Record<Parcel['agronomy']['texture'], number> = {
    arcilloso: 0.55,
    limoso: 0.44,
    franco: 0.36,
    arenoso: 0.24,
  };

  const baseCn = cnByTexture[parcel.agronomy.texture] ?? 75;
  const coverAdjCn = Math.round((70 - parcel.agronomy.vegetativeCoverPercent) * 0.12);
  const cn = Math.max(30, Math.min(100, baseCn + coverAdjCn));

  const baseC = cByTexture[parcel.agronomy.texture] ?? 0.4;
  const coverAdjC = (70 - parcel.agronomy.vegetativeCoverPercent) * 0.002;
  const coeficienteC = round(Math.max(0.05, Math.min(0.95, baseC + coverAdjC)), 2);

  return { cn, coeficienteC };
}

export function etiquetaMetodo(metodo: MetodoSimulacion): string {
  return metodo === 'SCS-CN' ? 'SCS-CN' : 'Método Racional';
}

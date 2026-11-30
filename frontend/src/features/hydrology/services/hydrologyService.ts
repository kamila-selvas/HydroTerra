// ─── Servicio de Simulación Hidrológica (ready para POST /api/v1/simulations) ──
import { ENV_CONFIG, httpRequest } from '@/shared/services/apiClient';
import { mockDb } from '@/shared/services/mockDatabase';
import { delay, relativeIso } from '@/shared/utils/formatters';
import { calcularSimulacionHidrologica, sugerirParametrosParcela } from '../lib/hydrology';
import { buildMockRiskMap } from '../lib/riskMaps';
import { buildMockThematicLayers } from '../lib/thematicLayers';
import type {
  MetodoSimulacion,
  RiskMapResponse,
  RiskType,
  SimulationRecord,
  SimulationRequestPayload,
  ThematicLayerResponse,
  ThematicVariable,
} from '../types';

interface SeedSimulationSpec {
  id: string;
  daysAgo: number;
  hoursAgo: number;
  parcelIndex: number;
  metodo: MetodoSimulacion;
  precipitacion_mm: number;
  intensidad_mmh: number;
  duracion_h: number;
  cnOffset?: number;
  cOffset?: number;
  usuario: string;
}

function buildInitialSimulations(): SimulationRecord[] {
  const parcels = mockDb.parcels;
  if (parcels.length === 0) return [];

  const seeds: SeedSimulationSpec[] = [
    {
      id: 'sim-hyd-101',
      daysAgo: 0,
      hoursAgo: 3,
      parcelIndex: 0,
      metodo: 'SCS-CN',
      precipitacion_mm: 85,
      intensidad_mmh: 28.5,
      duracion_h: 3.5,
      usuario: 'Dra. Sofía Alaminos Vega',
    },
    {
      id: 'sim-hyd-102',
      daysAgo: 1,
      hoursAgo: 5,
      parcelIndex: 0,
      metodo: 'Racional',
      precipitacion_mm: 62,
      intensidad_mmh: 24.0,
      duracion_h: 3.0,
      usuario: 'M.C. Carlos Mendoza Soto',
    },
    {
      id: 'sim-hyd-103',
      daysAgo: 3,
      hoursAgo: 2,
      parcelIndex: 1,
      metodo: 'SCS-CN',
      precipitacion_mm: 118,
      intensidad_mmh: 34.0,
      duracion_h: 4.0,
      cnOffset: 2,
      usuario: 'Dra. Sofía Alaminos Vega',
    },
    {
      id: 'sim-hyd-104',
      daysAgo: 7,
      hoursAgo: 6,
      parcelIndex: 2,
      metodo: 'SCS-CN',
      precipitacion_mm: 142,
      intensidad_mmh: 38.5,
      duracion_h: 4.5,
      usuario: 'M.C. Carlos Mendoza Soto',
    },
    {
      id: 'sim-hyd-105',
      daysAgo: 12,
      hoursAgo: 4,
      parcelIndex: 3,
      metodo: 'Racional',
      precipitacion_mm: 48,
      intensidad_mmh: 19.2,
      duracion_h: 2.5,
      cOffset: 0.04,
      usuario: 'Dra. Sofía Alaminos Vega',
    },
    {
      id: 'sim-hyd-106',
      daysAgo: 21,
      hoursAgo: 9,
      parcelIndex: 1,
      metodo: 'SCS-CN',
      precipitacion_mm: 32,
      intensidad_mmh: 14.0,
      duracion_h: 2.0,
      usuario: 'M.C. Carlos Mendoza Soto',
    },
    {
      id: 'sim-hyd-107',
      daysAgo: 34,
      hoursAgo: 1,
      parcelIndex: 2,
      metodo: 'Racional',
      precipitacion_mm: 96,
      intensidad_mmh: 31.0,
      duracion_h: 3.5,
      usuario: 'Dra. Sofía Alaminos Vega',
    },
  ];

  return seeds.map((seed) => {
    const parcel = parcels[seed.parcelIndex] ?? parcels[0];
    const suggested = sugerirParametrosParcela(parcel);
    const cn = Math.max(30, Math.min(100, suggested.cn + (seed.cnOffset ?? 0)));
    const coeficienteC = Number(
      Math.max(0.01, Math.min(1, suggested.coeficienteC + (seed.cOffset ?? 0))).toFixed(2),
    );

    const parametros = {
      metodo: seed.metodo,
      precipitacion_mm: seed.precipitacion_mm,
      intensidad_mmh: seed.intensidad_mmh,
      duracion_h: seed.duracion_h,
      cn,
      coeficienteC,
      area_ha: parcel.areaHa,
    };

    const output = calcularSimulacionHidrologica(parametros);

    return {
      id: seed.id,
      fecha: relativeIso(seed.daysAgo, seed.hoursAgo),
      parcelaId: parcel.id,
      parcelaNombre: parcel.name,
      parcelaMunicipio: parcel.municipality,
      usuario: seed.usuario,
      parametros,
      ...output,
      fuente: 'estimated',
    };
  });
}

let simulationsHistoryDb: SimulationRecord[] = buildInitialSimulations();

/**
 * Obtiene el historial de simulaciones hidrológicas.
 * En modo real consulta `GET /api/v1/simulations`.
 */
export async function getSimulationsHistory(parcelaId?: string): Promise<SimulationRecord[]> {
  if (!ENV_CONFIG.useMocks) {
    const query = parcelaId ? `?parcelaId=${encodeURIComponent(parcelaId)}` : '';
    return httpRequest<SimulationRecord[]>(`/api/v1/simulations${query}`);
  }

  await delay(280);
  const items = parcelaId
    ? simulationsHistoryDb.filter((item) => item.parcelaId === parcelaId)
    : simulationsHistoryDb;
  return [...items].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
}

/**
 * Ejecuta una simulación hidrológica (SCS-CN o Método Racional).
 * En modo real envía `POST /api/v1/simulations`.
 */
export async function runHydrologySimulation(
  payload: SimulationRequestPayload,
): Promise<SimulationRecord> {
  if (!ENV_CONFIG.useMocks) {
    return httpRequest<SimulationRecord>('/api/v1/simulations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  await delay(480);

  const parcelMeta = mockDb.parcels.find((p) => p.id === payload.parcelaId);
  const parametros = {
    metodo: payload.metodo,
    precipitacion_mm: payload.precipitacion_mm,
    intensidad_mmh: payload.intensidad_mmh,
    duracion_h: payload.duracion_h,
    cn: payload.cn,
    coeficienteC: payload.coeficienteC,
    area_ha: payload.area_ha,
  };

  const output = calcularSimulacionHidrologica(parametros);

  const created: SimulationRecord = {
    id: `sim-hyd-${Date.now()}`,
    fecha: new Date().toISOString(),
    parcelaId: payload.parcelaId,
    parcelaNombre: payload.parcelaNombre,
    parcelaMunicipio: parcelMeta?.municipality,
    usuario: payload.usuario,
    parametros,
    ...output,
    fuente: 'estimated',
  };

  simulationsHistoryDb = [created, ...simulationsHistoryDb];
  return created;
}

/**
 * Obtiene las capas temáticas georreferenciadas (polígono de parcela, GeoJSON de rutas
 * de flujo y capa raster PNG + BBox) para una simulación y variable hidrológica.
 * En modo real consulta `GET /api/v1/simulations/{id}/layers`.
 */
export async function getThematicLayers(
  parcelaId: string,
  variable: ThematicVariable,
  simulacionId?: string | null,
): Promise<ThematicLayerResponse> {
  const effectiveSimId = simulacionId || 'latest';

  if (!ENV_CONFIG.useMocks) {
    const query = new URLSearchParams({
      parcelaId,
      variable,
    }).toString();
    return httpRequest<ThematicLayerResponse>(
      `/api/v1/simulations/${encodeURIComponent(effectiveSimId)}/layers?${query}`,
    );
  }

  await delay(300);

  const parcel = mockDb.parcels.find((p) => p.id === parcelaId) ?? mockDb.parcels[0];
  if (!parcel) {
    throw new Error('No se encontró una parcela activa para generar las capas hidrológicas.');
  }

  const simulation =
    (simulacionId ? simulationsHistoryDb.find((s) => s.id === simulacionId) : undefined) ??
    simulationsHistoryDb.find((s) => s.parcelaId === parcel.id) ??
    simulationsHistoryDb[0] ??
    null;

  return buildMockThematicLayers(parcel, variable, simulation);
}

/**
 * Obtiene el mapa de susceptibilidad a inundación o erosión hídrica (RF-08),
 * puntos de desbordamiento y parcelas colindantes afectadas.
 * En modo real consulta `GET /api/v1/simulations/{id}/risk`.
 */
export async function getRiskMaps(
  parcelaId: string,
  tipo: RiskType,
  simulacionId?: string | null,
): Promise<RiskMapResponse> {
  const effectiveSimId = simulacionId || 'latest';

  if (!ENV_CONFIG.useMocks) {
    const query = new URLSearchParams({
      parcelaId,
      tipo,
    }).toString();
    return httpRequest<RiskMapResponse>(
      `/api/v1/simulations/${encodeURIComponent(effectiveSimId)}/risk?${query}`,
    );
  }

  await delay(300);

  const parcel = mockDb.parcels.find((p) => p.id === parcelaId) ?? mockDb.parcels[0];
  if (!parcel) {
    throw new Error('No se encontró una parcela activa para generar el mapa de riesgos.');
  }

  const simulation =
    (simulacionId ? simulationsHistoryDb.find((s) => s.id === simulacionId) : undefined) ??
    simulationsHistoryDb.find((s) => s.parcelaId === parcel.id) ??
    simulationsHistoryDb[0] ??
    null;

  return buildMockRiskMap(parcel, tipo, simulation);
}

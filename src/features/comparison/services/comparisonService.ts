// ─── Mock service – Comparison ─────────────────────────────────────────────────
import type { Escenario, ResultadoEscenario, ComparativaItem } from '../types'

const delay = (ms = 600) => new Promise((r) => setTimeout(r, ms))

export const MOCK_ESCENARIOS: Escenario[] = [
  {
    id: 'esc-001',
    nombre: 'Escenario Base 2024',
    descripcion: 'Condición actual sin intervención',
    parcelaId: 'par-001',
    parcelaNombre: 'Parcela Norte – Cintalapa',
    fechaCreacion: '2024-01-15',
    fuente: 'medido',
    parametros: { cn: 78, area_ha: 12.5, pendiente_pct: 3.2 },
  },
  {
    id: 'esc-002',
    nombre: 'Con terrazas de formación lenta',
    descripcion: 'Implementación de terrazas en parcela norte',
    parcelaId: 'par-001',
    parcelaNombre: 'Parcela Norte – Cintalapa',
    fechaCreacion: '2024-02-20',
    fuente: 'estimado',
    parametros: { cn: 65, area_ha: 12.5, pendiente_pct: 1.8 },
  },
  {
    id: 'esc-003',
    nombre: 'Con cobertura vegetal máxima',
    descripcion: 'Simulación con cobertura de pastizal denso',
    parcelaId: 'par-001',
    parcelaNombre: 'Parcela Norte – Cintalapa',
    fechaCreacion: '2024-03-10',
    fuente: 'estimado',
    parametros: { cn: 58, area_ha: 12.5, pendiente_pct: 3.2 },
  },
]

export const MOCK_RESULTADOS: ResultadoEscenario[] = Array.from({ length: 12 }, (_, i) => ({
  escenarioId: 'esc-001',
  fecha: `2024-${String(i + 1).padStart(2, '0')}-01`,
  precipitacion_mm: 50 + Math.random() * 100,
  escurrimiento_mm: 15 + Math.random() * 40,
  volumen_m3: (15 + Math.random() * 40) * 125,
  fuente: 'medido' as const,
}))

export const MOCK_COMPARATIVA: ComparativaItem[] = Array.from({ length: 12 }, (_, i) => ({
  periodo: `${String(i + 1).padStart(2, '0')}/2024`,
  escenarios: MOCK_ESCENARIOS.map((esc) => ({
    escenarioId: esc.id,
    nombre: esc.nombre,
    escurrimiento_mm: (20 - i * 0.3) * (esc.parametros.cn / 78),
    volumen_m3: (20 - i * 0.3) * (esc.parametros.cn / 78) * esc.parametros.area_ha * 10,
  })),
}))

export async function getEscenarios(): Promise<Escenario[]> {
  await delay()
  return MOCK_ESCENARIOS
}

export async function getComparativa(escenariosIds: string[]): Promise<ComparativaItem[]> {
  await delay(800)
  if (escenariosIds.length === 0) return []
  return MOCK_COMPARATIVA.map((item) => ({
    ...item,
    escenarios: item.escenarios.filter((e) => escenariosIds.includes(e.escenarioId)),
  }))
}

export async function getResultados(escenarioId: string): Promise<ResultadoEscenario[]> {
  await delay()
  return MOCK_RESULTADOS.map((r) => ({ ...r, escenarioId }))
}

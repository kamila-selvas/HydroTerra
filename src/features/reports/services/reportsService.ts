// ─── Mock service – Reports ────────────────────────────────────────────────────
import type { Reporte, ConfigReporte } from '../types'

const delay = (ms = 600) => new Promise((r) => setTimeout(r, ms))

export const MOCK_REPORTES: Reporte[] = [
  {
    id: 'rep-001',
    titulo: 'Reporte Mensual Septiembre 2024',
    fechaGeneracion: '2024-10-02T09:15:00',
    periodo: '01/09/2024 – 30/09/2024',
    formato: 'pdf',
    estado: 'listo',
    url: '#',
    tamano_kb: 1240,
  },
  {
    id: 'rep-002',
    titulo: 'Comparativa Escenarios Q3 2024',
    fechaGeneracion: '2024-10-15T11:30:00',
    periodo: '01/07/2024 – 30/09/2024',
    formato: 'excel',
    estado: 'listo',
    url: '#',
    tamano_kb: 456,
  },
  {
    id: 'rep-003',
    titulo: 'Historial Anual 2024',
    fechaGeneracion: '2024-11-01T08:00:00',
    periodo: '01/01/2024 – 31/10/2024',
    formato: 'csv',
    estado: 'listo',
    url: '#',
    tamano_kb: 88,
  },
]

export async function getReportes(): Promise<Reporte[]> {
  await delay()
  return MOCK_REPORTES
}

export async function generarReporte(config: ConfigReporte): Promise<Reporte> {
  await delay(1500)
  return {
    id: `rep-${Date.now()}`,
    titulo: config.titulo,
    fechaGeneracion: new Date().toISOString(),
    periodo: `${config.periodo_inicio} – ${config.periodo_fin}`,
    formato: config.formato,
    estado: 'listo',
    url: '#',
    tamano_kb: Math.floor(200 + Math.random() * 1000),
  }
}

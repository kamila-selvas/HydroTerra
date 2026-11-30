import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Espera asíncrona para simular latencia de red en servicios mock */
export const delay = (ms = 400) => new Promise<void>((r) => setTimeout(r, ms))

/** Genera un timestamp ISO relativo a `new Date()` */
export function relativeIso(daysAgo: number, hoursAgo = 0): string {
  return new Date(Date.now() - (daysAgo * 24 + hoursAgo) * 3600 * 1000).toISOString()
}

/** Formatea una fecha a YYYY-MM-DD en zona horaria local */
export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Rango de fechas por defecto: último año calendario hasta hoy */
export function getLastYearDateRange(): { desde: string; hasta: string } {
  const hoy = new Date()
  const haceUnAnio = new Date(hoy)
  haceUnAnio.setFullYear(haceUnAnio.getFullYear() - 1)
  return {
    desde: toLocalIsoDate(haceUnAnio),
    hasta: toLocalIsoDate(hoy),
  }
}

/** Formatea una fecha a dd/mm/yyyy */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

/** Formatea dd/mm/yyyy hh:mm */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Número con decimales */
export function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString('es-MX', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** Escapa una celda para exportación CSV segura */
export function escapeCsvCell(val: string | number | undefined): string {
  const s = String(val ?? '')
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

/** Dispara la descarga de un Blob en el navegador y libera su URL */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/** Estilo compartido para tooltips de Recharts con soporte light/dark */
export const RECHARTS_TOOLTIP_STYLE: React.CSSProperties = {
  fontSize: 12,
  backgroundColor: 'hsl(var(--popover))',
  borderColor: 'hsl(var(--border))',
  color: 'hsl(var(--popover-foreground))',
  borderRadius: '0.5rem',
}

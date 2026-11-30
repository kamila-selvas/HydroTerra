import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import { downloadBlob, formatDate } from '@/shared/utils/formatters'
import type {
  ColumnMapping,
  Estacion,
  ParsedImportRow,
  RawImportRow,
  SystemImportField,
} from '../types'

export const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024 // 10 MB

export const SYSTEM_FIELDS: {
  key: SystemImportField
  label: string
  required: boolean
  hint: string
}[] = [
  {
    key: 'estacion_codigo',
    label: 'Código de estación',
    required: true,
    hint: 'Clave registrada (ej. CHIS-001)',
  },
  {
    key: 'fecha_inicio',
    label: 'Fecha y hora de inicio',
    required: true,
    hint: 'Formato dd/mm/yyyy HH:mm o ISO',
  },
  {
    key: 'fecha_fin',
    label: 'Fecha y hora de fin',
    required: true,
    hint: 'Posterior a la fecha de inicio',
  },
  {
    key: 'precipitacion_mm',
    label: 'Precipitación acumulada (mm)',
    required: true,
    hint: 'Número ≥ 0 y ≤ 1 000 mm',
  },
  {
    key: 'intensidad_mm_h',
    label: 'Intensidad máxima (mm/h)',
    required: true,
    hint: 'Número ≥ 0 y ≤ 500 mm/h',
  },
]

const FIELD_ALIASES: Record<SystemImportField, string[]> = {
  estacion_codigo: [
    'estacion_codigo',
    'codigo_estacion',
    'estacion',
    'codigo',
    'clave',
    'estacion_id',
    'station_code',
    'station',
  ],
  fecha_inicio: [
    'fecha_inicio',
    'inicio',
    'fecha_ini',
    'start_date',
    'start',
    'fecha_hora_inicio',
  ],
  fecha_fin: [
    'fecha_fin',
    'fin',
    'fecha_termino',
    'end_date',
    'end',
    'fecha_hora_fin',
  ],
  precipitacion_mm: [
    'precipitacion_mm',
    'precipitacion',
    'precip_mm',
    'lluvia_mm',
    'lluvia',
    'rain_mm',
    'mm',
  ],
  intensidad_mm_h: [
    'intensidad_mm_h',
    'intensidad_mmh',
    'intensidad',
    'int_max',
    'intensidad_max',
    'intensity',
    'mm_h',
  ],
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s\-./]+/g, '_')
}

export function autoSuggestMapping(headers: string[]): ColumnMapping {
  const normalizedMap = new Map<string, string>()
  headers.forEach((h) => normalizedMap.set(normalizeHeader(h), h))

  const mapping: ColumnMapping = {
    estacion_codigo: '',
    fecha_inicio: '',
    fecha_fin: '',
    precipitacion_mm: '',
    intensidad_mm_h: '',
  }

  for (const field of SYSTEM_FIELDS) {
    const aliases = FIELD_ALIASES[field.key]
    for (const alias of aliases) {
      const match = normalizedMap.get(alias)
      if (match) {
        mapping[field.key] = match
        break
      }
    }
    if (!mapping[field.key]) {
      // Búsqueda parcial si no hubo coincidencia exacta
      const partial = headers.find((h) => {
        const norm = normalizeHeader(h)
        return aliases.some((a) => norm.includes(a) || a.includes(norm))
      })
      if (partial) mapping[field.key] = partial
    }
  }

  return mapping
}

export async function parseRainfallFile(
  file: File,
): Promise<{ headers: string[]; rows: RawImportRow[] }> {
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    throw new Error('El archivo excede el tamaño máximo permitido de 10 MB.')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!['csv', 'xlsx', 'xls'].includes(ext)) {
    throw new Error('Formato no soportado. Usa archivos .csv, .xlsx o .xls.')
  }

  if (ext === 'csv') {
    return new Promise((resolve, reject) => {
      Papa.parse<RawImportRow>(file, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (h) => h.trim(),
        complete: (results) => {
          const headers = (results.meta.fields ?? []).filter((h) => h.length > 0)
          if (headers.length === 0) {
            reject(new Error('No se detectaron encabezados en el archivo CSV.'))
            return
          }
          if (results.data.length === 0) {
            reject(new Error('El archivo CSV no contiene filas de datos.'))
            return
          }
          resolve({ headers, rows: results.data })
        },
        error: (err) => reject(new Error(`Error al leer CSV: ${err.message}`)),
      })
    })
  }

  // Excel (.xlsx / .xls)
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) {
    throw new Error('El libro de Excel no contiene hojas.')
  }

  const sheet = workbook.Sheets[firstSheetName]
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  })

  if (matrix.length < 2) {
    throw new Error('La hoja de Excel debe incluir encabezados y al menos una fila de datos.')
  }

  const rawHeaders = matrix[0].map((cell) => String(cell ?? '').trim())
  const headers = rawHeaders.filter((h) => h.length > 0)
  if (headers.length === 0) {
    throw new Error('No se detectaron encabezados válidos en la primera fila.')
  }

  const rows: RawImportRow[] = []
  for (let i = 1; i < matrix.length; i++) {
    const rowArr = matrix[i]
    const isEmpty = rowArr.every((c) => String(c ?? '').trim() === '')
    if (isEmpty) continue

    const obj: RawImportRow = {}
    rawHeaders.forEach((header, colIdx) => {
      if (header) {
        obj[header] = rowArr[colIdx] ?? ''
      }
    })
    rows.push(obj)
  }

  if (rows.length === 0) {
    throw new Error('No se encontraron filas con datos en la hoja de Excel.')
  }

  return { headers, rows }
}

export function parseFlexibleDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }
  const str = String(value ?? '').trim()
  if (!str) return null

  // Formato dd/mm/yyyy [HH:mm[:ss]] o dd-mm-yyyy [HH:mm[:ss]]
  const dmyMatch = str.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  )
  if (dmyMatch) {
    const day = Number(dmyMatch[1])
    const month = Number(dmyMatch[2])
    const year = Number(dmyMatch[3])
    const hour = Number(dmyMatch[4] ?? 0)
    const min = Number(dmyMatch[5] ?? 0)
    const sec = Number(dmyMatch[6] ?? 0)
    const d = new Date(year, month - 1, day, hour, min, sec)
    if (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    ) {
      return d
    }
    return null
  }

  // ISO o yyyy-mm-dd HH:mm
  const normalized = str.includes(' ') && !str.includes('T') ? str.replace(' ', 'T') : str
  const parsed = new Date(normalized)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function parseNumeric(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }
  const str = String(value ?? '').trim().replace(',', '.')
  if (!str) return null
  const num = Number(str)
  return Number.isFinite(num) ? num : null
}

export function validateImportRows(
  rows: RawImportRow[],
  mapping: ColumnMapping,
  estaciones: Estacion[],
): ParsedImportRow[] {
  const stationByCode = new Map<string, Estacion>()
  estaciones.forEach((est) => {
    stationByCode.set(est.clave.trim().toUpperCase(), est)
  })

  return rows.map((raw, idx) => {
    const errors: string[] = []

    const rawCode = String(raw[mapping.estacion_codigo] ?? '').trim()
    const station = rawCode ? stationByCode.get(rawCode.toUpperCase()) : undefined
    if (!rawCode) {
      errors.push('Código de estación vacío')
    } else if (!station) {
      errors.push(`Estación inexistente (${rawCode})`)
    }

    const rawStart = raw[mapping.fecha_inicio]
    const rawEnd = raw[mapping.fecha_fin]
    const startDate = parseFlexibleDate(rawStart)
    const endDate = parseFlexibleDate(rawEnd)

    if (!startDate) {
      errors.push('Fecha de inicio inválida')
    }
    if (!endDate) {
      errors.push('Fecha de fin inválida')
    }
    let duracion_h: number | undefined
    if (startDate && endDate) {
      const diffMs = endDate.getTime() - startDate.getTime()
      if (diffMs <= 0) {
        errors.push('Fecha fin < inicio')
      } else {
        duracion_h = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2))
      }
    }

    const precip = parseNumeric(raw[mapping.precipitacion_mm])
    if (precip === null) {
      errors.push('Precipitación no numérica')
    } else if (precip < 0 || precip > 1000) {
      errors.push('Precipitación fuera de rango (0–1000 mm)')
    }

    const intensidad = parseNumeric(raw[mapping.intensidad_mm_h])
    if (intensidad === null) {
      errors.push('Intensidad no numérica')
    } else if (intensidad < 0 || intensidad > 500) {
      errors.push('Intensidad fuera de rango (0–500 mm/h)')
    }

    return {
      rowIndex: idx + 1,
      raw,
      estacionCodigo: rawCode || '—',
      estacionId: station?.id,
      estacionNombre: station?.nombre,
      fechaInicio: startDate ? startDate.toISOString() : String(rawStart ?? '—'),
      fechaFin: endDate ? endDate.toISOString() : String(rawEnd ?? '—'),
      duracion_h,
      precipitacion_mm: precip ?? undefined,
      intensidad_mm_h: intensidad ?? undefined,
      isValid: errors.length === 0,
      errors,
    }
  })
}

export function downloadCsvTemplate(): void {
  const headers = [
    'estacion_codigo',
    'fecha_inicio',
    'fecha_fin',
    'precipitacion_mm',
    'intensidad_mm_h',
  ]
  const haceCincoDias = new Date(Date.now() - 5 * 24 * 3600 * 1000)
  const haceDosDias = new Date(Date.now() - 2 * 24 * 3600 * 1000)
  const d1 = formatDate(haceCincoDias)
  const d2 = formatDate(haceDosDias)

  const sampleRows = [
    ['CHIS-001', `${d1} 14:00`, `${d1} 20:30`, '42.3', '18.6'],
    ['CHIS-002', `${d2} 08:00`, `${d2} 16:00`, '67.8', '24.1'],
  ]
  const csvContent = [headers.join(','), ...sampleRows.map((r) => r.join(','))].join('\n')
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  downloadBlob(blob, 'plantilla_lluvias_hydroterra.csv')
}

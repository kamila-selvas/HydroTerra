import { ArrowLeft, CheckCircle2, AlertTriangle, Upload, FileCheck2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { cn, formatDateTime, formatNumber } from '@/shared/lib/utils'
import type { ParsedImportRow } from '../types'

interface ImportStepPreviewProps {
  rows: ParsedImportRow[]
  onlyValid: boolean
  onToggleOnlyValid: (val: boolean) => void
  onBack: () => void
  onConfirm: () => void
  disabled: boolean
}

export function ImportStepPreview({
  rows,
  onlyValid,
  onToggleOnlyValid,
  onBack,
  onConfirm,
  disabled,
}: ImportStepPreviewProps) {
  const totalCount = rows.length
  const validCount = rows.filter((r) => r.isValid).length
  const errorCount = totalCount - validCount
  const previewRows = rows.slice(0, 50)

  const canImport = onlyValid ? validCount > 0 : errorCount === 0 && validCount > 0

  return (
    <div className="space-y-4">
      {/* Resumen */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total filas</p>
            <p className="text-2xl font-bold mt-0.5">{totalCount}</p>
          </CardContent>
        </Card>
        <Card className="border-green-200 dark:border-green-900">
          <CardContent className="p-4">
            <p className="text-xs text-green-700 dark:text-green-400">Válidas</p>
            <p className="text-2xl font-bold text-green-700 dark:text-green-400 mt-0.5">
              {validCount}
            </p>
          </CardContent>
        </Card>
        <Card className={errorCount > 0 ? 'border-red-200 dark:border-red-900' : undefined}>
          <CardContent className="p-4">
            <p className="text-xs text-red-700 dark:text-red-400">Con error</p>
            <p className="text-2xl font-bold text-red-700 dark:text-red-400 mt-0.5">
              {errorCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabla de validación */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-primary" />
                Paso 3 · Vista previa y validación
              </CardTitle>
              <CardDescription className="mt-1">
                Mostrando las primeras {previewRows.length} de {totalCount} filas detectadas.
              </CardDescription>
            </div>

            {errorCount > 0 && (
              <label className="flex items-center gap-2 text-sm cursor-pointer select-none rounded-md border px-3 py-1.5 bg-muted/30">
                <input
                  type="checkbox"
                  checked={onlyValid}
                  onChange={(e) => onToggleOnlyValid(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>Importar solo filas válidas ({validCount})</span>
              </label>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto max-h-[420px] overflow-y-auto border-t">
            <table className="w-full text-xs">
              <thead className="bg-muted/60 sticky top-0 z-10">
                <tr className="border-b">
                  <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">#</th>
                  <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Estación</th>
                  <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Inicio</th>
                  <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Fin</th>
                  <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">Precip. (mm)</th>
                  <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">Int. (mm/h)</th>
                  <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Estado / Motivo</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {previewRows.map((row) => (
                  <tr
                    key={row.rowIndex}
                    className={cn(
                      row.isValid
                        ? 'bg-green-50/70 dark:bg-green-950/20'
                        : 'bg-red-50/80 dark:bg-red-950/25',
                    )}
                  >
                    <td className="px-3 py-2 font-mono text-muted-foreground">{row.rowIndex}</td>
                    <td className="px-3 py-2 font-medium">
                      <span>{row.estacionCodigo}</span>
                      {row.estacionNombre && (
                        <span className="block text-[11px] text-muted-foreground truncate max-w-[140px]">
                          {row.estacionNombre}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {row.isValid || !Number.isNaN(new Date(row.fechaInicio).getTime())
                        ? formatDateTime(row.fechaInicio)
                        : row.fechaInicio}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {row.isValid || !Number.isNaN(new Date(row.fechaFin).getTime())
                        ? formatDateTime(row.fechaFin)
                        : row.fechaFin}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {row.precipitacion_mm !== undefined
                        ? `${formatNumber(row.precipitacion_mm, 1)} mm`
                        : String(row.raw[Object.keys(row.raw)[3] ?? ''] ?? '—')}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {row.intensidad_mm_h !== undefined
                        ? `${formatNumber(row.intensidad_mm_h, 1)} mm/h`
                        : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {row.isValid ? (
                        <Badge variant="medido" className="gap-1 text-[10px]">
                          <CheckCircle2 className="h-3 w-3" />
                          Válida
                        </Badge>
                      ) : (
                        <div className="flex items-start gap-1.5 text-red-700 dark:text-red-300">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          <span>{row.errors.join(' · ')}</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3 p-4 border-t bg-card">
            <Button type="button" variant="outline" onClick={onBack} className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Anterior
            </Button>

            <div className="flex items-center gap-3">
              {!canImport && errorCount > 0 && !onlyValid && (
                <span className="text-xs text-destructive">
                  Corrige los errores o activa "Importar solo filas válidas".
                </span>
              )}
              <Button
                type="button"
                onClick={onConfirm}
                disabled={!canImport || disabled}
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                Importar {onlyValid ? validCount : totalCount} eventos
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

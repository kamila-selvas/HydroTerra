import { ArrowLeft, CheckCircle2, AlertTriangle, Upload, FileCheck2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Button } from '@/shared/components/Button';
import { Badge } from '@/shared/components/Badge';
import { KpiCard } from '@/shared/components/StateFeedback';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatNumber } from '@/shared/utils/formatters';
import type { ParsedImportRow } from '../types';

interface ImportStepPreviewProps {
  rows: ParsedImportRow[];
  onlyValid: boolean;
  onToggleOnlyValid: (val: boolean) => void;
  onBack: () => void;
  onConfirm: () => void;
  disabled: boolean;
}

export function ImportStepPreview({
  rows,
  onlyValid,
  onToggleOnlyValid,
  onBack,
  onConfirm,
  disabled,
}: ImportStepPreviewProps) {
  const totalCount = rows.length;
  const validCount = rows.filter((r) => r.isValid).length;
  const errorCount = totalCount - validCount;
  const previewRows = rows.slice(0, 50);

  const canImport = onlyValid ? validCount > 0 : errorCount === 0 && validCount > 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Total filas" value={totalCount} meta="Leídas del archivo" />
        <KpiCard label="Válidas" value={validCount} meta="Listas para importar" />
        <KpiCard label="Con error" value={errorCount} meta="Requieren revisión u omisión" />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileCheck2 className="h-4 w-4 text-hydro" />
                Paso 3 · Vista previa y validación
              </CardTitle>
              <CardDescription className="mt-1">
                Mostrando las primeras {previewRows.length} de {totalCount} filas detectadas.
              </CardDescription>
            </div>

            {errorCount > 0 && (
              <label className="flex cursor-pointer select-none items-center gap-2 rounded border border-border-subtle bg-surface-subtle px-3 py-1.5 text-sm font-medium text-ink-primary">
                <input
                  type="checkbox"
                  checked={onlyValid}
                  onChange={(e) => onToggleOnlyValid(e.target.checked)}
                  className="h-4 w-4 accent-brand-secondary"
                />
                <span>Importar solo filas válidas ({validCount})</span>
              </label>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="max-h-[420px] overflow-x-auto overflow-y-auto border-t border-border-light">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10 bg-surface-subtle">
                <tr className="border-b border-border-light">
                  <th className="px-3 py-2.5 text-left font-bold text-ink-secondary">#</th>
                  <th className="px-3 py-2.5 text-left font-bold text-ink-secondary">Estación</th>
                  <th className="px-3 py-2.5 text-left font-bold text-ink-secondary">Inicio</th>
                  <th className="px-3 py-2.5 text-left font-bold text-ink-secondary">Fin</th>
                  <th className="px-3 py-2.5 text-right font-bold text-ink-secondary">Precip. (mm)</th>
                  <th className="px-3 py-2.5 text-right font-bold text-ink-secondary">Int. (mm/h)</th>
                  <th className="px-3 py-2.5 text-left font-bold text-ink-secondary">Estado / Motivo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-light">
                {previewRows.map((row) => (
                  <tr
                    key={row.rowIndex}
                    className={cn(row.isValid ? 'bg-status-success-bg/70' : 'bg-status-error-bg/80')}
                  >
                    <td className="px-3 py-2 font-mono text-ink-secondary">{row.rowIndex}</td>
                    <td className="px-3 py-2 font-semibold text-ink-primary">
                      <span>{row.estacionCodigo}</span>
                      {row.estacionNombre && (
                        <span className="block max-w-[140px] truncate text-[11px] font-normal text-ink-secondary">
                          {row.estacionNombre}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-ink-primary">
                      {row.isValid || !Number.isNaN(new Date(row.fechaInicio).getTime())
                        ? formatDateTime(row.fechaInicio)
                        : row.fechaInicio}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-ink-primary">
                      {row.isValid || !Number.isNaN(new Date(row.fechaFin).getTime())
                        ? formatDateTime(row.fechaFin)
                        : row.fechaFin}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-ink-primary">
                      {row.precipitacion_mm !== undefined
                        ? `${formatNumber(row.precipitacion_mm, 1)} mm`
                        : '—'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-ink-primary">
                      {row.intensidad_mm_h !== undefined
                        ? `${formatNumber(row.intensidad_mm_h, 1)} mm/h`
                        : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {row.isValid ? (
                        <Badge variant="success" className="text-[10px]">
                          <CheckCircle2 className="h-3 w-3" />
                          Válida
                        </Badge>
                      ) : (
                        <div className="flex items-start gap-1.5 text-status-error">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{row.errors.join(' · ')}</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-light bg-surface-card p-4">
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" />
              Anterior
            </Button>

            <div className="flex items-center gap-3">
              {!canImport && errorCount > 0 && !onlyValid && (
                <span className="text-xs font-semibold text-status-error">
                  Corrige los errores o activa "Importar solo filas válidas".
                </span>
              )}
              <Button variant="primary" onClick={onConfirm} disabled={!canImport || disabled}>
                <Upload className="h-4 w-4" />
                Importar {onlyValid ? validCount : totalCount} eventos
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

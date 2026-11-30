import { ArrowLeft, ArrowRight, Columns3, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Button } from '@/shared/components/Button';
import { Select } from '@/shared/components/FormControls';
import { Badge } from '@/shared/components/Badge';
import { SYSTEM_FIELDS } from '../lib/importParser';
import type { ColumnMapping, RawImportRow, SystemImportField } from '../types';

interface ImportStepMappingProps {
  headers: string[];
  sampleRow: RawImportRow | undefined;
  mapping: ColumnMapping;
  onChangeMapping: (field: SystemImportField, header: string) => void;
  onAutoSuggest: () => void;
  onBack: () => void;
  onNext: () => void;
}

export function ImportStepMapping({
  headers,
  sampleRow,
  mapping,
  onChangeMapping,
  onAutoSuggest,
  onBack,
  onNext,
}: ImportStepMappingProps) {
  const allRequiredMapped = SYSTEM_FIELDS.every((f) => !f.required || Boolean(mapping[f.key]));

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Columns3 className="h-4 w-4 text-hydro" />
              Paso 2 · Mapeo de columnas
            </CardTitle>
            <CardDescription className="mt-1">
              Asigna cada columna detectada en tu archivo al campo correspondiente de HydroTerra.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={onAutoSuggest}>
            <Sparkles className="h-3.5 w-3.5 text-hydro" />
            Auto-sugerir por nombre
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="divide-y divide-border-light rounded-md border border-border-subtle">
          {SYSTEM_FIELDS.map((field) => {
            const selectedHeader = mapping[field.key];
            const sampleValue =
              selectedHeader && sampleRow ? String(sampleRow[selectedHeader] ?? '') : '';

            return (
              <div
                key={field.key}
                className="grid grid-cols-1 items-center gap-3 p-3.5 md:grid-cols-12"
              >
                <div className="md:col-span-5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink-primary">{field.label}</span>
                    {field.required && (
                      <Badge variant="neutral" className="text-[10px]">
                        Obligatorio
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-secondary">{field.hint}</p>
                </div>

                <div className="md:col-span-4">
                  <Select
                    aria-label={`Columna para ${field.label}`}
                    value={selectedHeader}
                    onChange={(e) => onChangeMapping(field.key, e.target.value)}
                  >
                    <option value="">— Seleccionar columna —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="text-xs md:col-span-3">
                  <span className="block text-ink-secondary">Ejemplo (fila 1):</span>
                  <span className="block truncate font-mono text-ink-primary">
                    {sampleValue || '—'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {!allRequiredMapped && (
          <p className="text-xs font-semibold text-status-warning">
            Asigna todas las columnas obligatorias para continuar a la vista previa.
          </p>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Anterior
          </Button>
          <Button variant="primary" onClick={onNext} disabled={!allRequiredMapped}>
            Validar y previsualizar
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

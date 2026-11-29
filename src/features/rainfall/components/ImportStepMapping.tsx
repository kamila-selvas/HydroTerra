import { ArrowLeft, ArrowRight, Columns3, Sparkles } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { Badge } from '@/shared/ui/badge'
import { SYSTEM_FIELDS } from '../lib/importParser'
import type { ColumnMapping, RawImportRow, SystemImportField } from '../types'

interface ImportStepMappingProps {
  headers: string[]
  sampleRow: RawImportRow | undefined
  mapping: ColumnMapping
  onChangeMapping: (field: SystemImportField, header: string) => void
  onAutoSuggest: () => void
  onBack: () => void
  onNext: () => void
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
  const allRequiredMapped = SYSTEM_FIELDS.every((f) => !f.required || Boolean(mapping[f.key]))

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Columns3 className="h-4 w-4 text-primary" />
              Paso 2 · Mapeo de columnas
            </CardTitle>
            <CardDescription className="mt-1">
              Asigna cada columna detectada en tu archivo al campo correspondiente de HydroTerra.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={onAutoSuggest}>
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Auto-sugerir por nombre
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="divide-y rounded-md border">
          {SYSTEM_FIELDS.map((field) => {
            const selectedHeader = mapping[field.key]
            const sampleValue = selectedHeader && sampleRow ? String(sampleRow[selectedHeader] ?? '') : ''

            return (
              <div
                key={field.key}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3.5"
              >
                <div className="md:col-span-5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{field.label}</span>
                    {field.required && <Badge variant="outline" className="text-[10px]">Obligatorio</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{field.hint}</p>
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

                <div className="md:col-span-3 text-xs">
                  <span className="text-muted-foreground block">Ejemplo (fila 1):</span>
                  <span className="font-mono text-foreground truncate block">
                    {sampleValue || '—'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {!allRequiredMapped && (
          <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
            Asigna todas las columnas obligatorias para continuar a la vista previa.
          </p>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button type="button" variant="outline" onClick={onBack} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Anterior
          </Button>
          <Button type="button" onClick={onNext} disabled={!allRequiredMapped} className="gap-2">
            Validar y previsualizar
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

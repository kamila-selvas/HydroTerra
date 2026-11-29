import { useRef, useState } from 'react'
import {
  Upload,
  FileSpreadsheet,
  FileText,
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { cn, formatNumber } from '@/shared/lib/utils'
import { downloadCsvTemplate } from '../lib/importParser'

interface ImportStepUploadProps {
  disabled: boolean
  isParsing: boolean
  parseError: string | null
  selectedFile: File | null
  detectedRowsCount: number
  detectedHeadersCount: number
  onFileSelected: (file: File) => void
  onNext: () => void
}

export function ImportStepUpload({
  disabled,
  isParsing,
  parseError,
  selectedFile,
  detectedRowsCount,
  detectedHeadersCount,
  onFileSelected,
  onNext,
}: ImportStepUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (disabled || isParsing) return
    const file = e.dataTransfer.files[0]
    if (file) onFileSelected(file)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFileSelected(file)
    e.target.value = ''
  }

  const canProceed = !!selectedFile && !isParsing && !parseError && detectedRowsCount > 0

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Upload className="h-4 w-4 text-primary" />
                Paso 1 · Subir archivo de eventos de lluvia
              </CardTitle>
              <CardDescription className="mt-1">
                Formatos aceptados: <code className="text-xs">.csv</code>,{' '}
                <code className="text-xs">.xlsx</code>, <code className="text-xs">.xls</code> (máx. 10 MB)
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={downloadCsvTemplate}
            >
              <Download className="h-4 w-4 text-primary" />
              Descargar plantilla CSV
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault()
              if (!disabled) setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onClick={() => !disabled && !isParsing && inputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !disabled && !isParsing) {
                e.preventDefault()
                inputRef.current?.click()
              }
            }}
            className={cn(
              'border-2 border-dashed rounded-lg p-10 text-center transition-colors',
              disabled
                ? 'border-gray-200 opacity-60 cursor-not-allowed'
                : isDragging
                  ? 'border-primary bg-primary-50/70 dark:bg-primary-900/20 cursor-pointer'
                  : 'border-blue-200 hover:border-primary hover:bg-blue-50/60 dark:hover:bg-blue-900/10 cursor-pointer',
            )}
          >
            <div className="flex justify-center gap-4 mb-3">
              <FileSpreadsheet className="h-10 w-10 text-green-600 opacity-80" />
              <FileText className="h-10 w-10 text-blue-500 opacity-80" />
            </div>
            <p className="text-sm font-medium text-foreground">
              {isParsing
                ? 'Leyendo y analizando archivo…'
                : 'Arrastra tu archivo aquí o haz clic para seleccionarlo'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Columnas esperadas: estacion_codigo, fecha_inicio, fecha_fin, precipitacion_mm, intensidad_mm_h
            </p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xls,.xlsx"
            className="hidden"
            onChange={handleInputChange}
            disabled={disabled || isParsing}
          />

          {isParsing && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Procesando archivo en el navegador…
            </div>
          )}

          {parseError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {canProceed && selectedFile && (
            <div className="flex items-center justify-between flex-wrap gap-3 rounded-md border border-green-200 bg-green-50/70 dark:border-green-900 dark:bg-green-900/15 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatNumber(selectedFile.size / 1024, 1)} KB · {detectedHeadersCount} columnas ·{' '}
                    {detectedRowsCount} filas detectadas
                  </p>
                </div>
              </div>
              <Badge variant="medido">Listo para mapear</Badge>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button onClick={onNext} disabled={!canProceed || disabled} className="gap-2">
              Continuar a mapeo
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

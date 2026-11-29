import { CheckCircle2, History, Loader2, RotateCcw, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { formatDateTime } from '@/shared/lib/utils'
import type { ImportResult } from '../types'

interface ImportStepConfirmProps {
  progress: number
  isUploading: boolean
  error: string | null
  result: ImportResult | null
  onGoToHistory: () => void
  onReset: () => void
}

export function ImportStepConfirm({
  progress,
  isUploading,
  error,
  result,
  onGoToHistory,
  onReset,
}: ImportStepConfirmProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Paso 4 · Confirmación de importación</CardTitle>
        <CardDescription>
          {isUploading
            ? 'Procesando y registrando eventos medidos en la base de datos…'
            : error
              ? 'Ocurrió un problema durante el envío.'
              : 'Importación completada.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Barra de progreso */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="flex items-center gap-2 text-muted-foreground">
              {isUploading && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
              {isUploading ? 'Importando registros…' : error ? 'Error' : 'Completado'}
            </span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Resultado final */}
        {result && !isUploading && (
          <div className="rounded-lg border border-green-200 bg-green-50/70 dark:border-green-900 dark:bg-green-900/15 p-5 space-y-4">
            <div className="flex items-center gap-2.5 text-green-800 dark:text-green-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold text-sm">
                  {result.importadas} eventos importados correctamente
                </p>
                <p className="text-xs opacity-80">
                  Fecha de carga: {formatDateTime(result.fechaImportacion)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-md bg-white/80 dark:bg-gray-900/50 p-3 border">
                <p className="text-lg font-bold">{result.totalProcesadas}</p>
                <p className="text-[11px] text-muted-foreground">Procesadas</p>
              </div>
              <div className="rounded-md bg-white/80 dark:bg-gray-900/50 p-3 border">
                <p className="text-lg font-bold text-green-700 dark:text-green-400">
                  {result.importadas}
                </p>
                <p className="text-[11px] text-muted-foreground">Importadas</p>
              </div>
              <div className="rounded-md bg-white/80 dark:bg-gray-900/50 p-3 border">
                <p className="text-lg font-bold text-amber-700 dark:text-amber-400">
                  {result.omitidas}
                </p>
                <p className="text-[11px] text-muted-foreground">Omitidas</p>
              </div>
            </div>
          </div>
        )}

        {/* Acciones finales */}
        {!isUploading && (
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t">
            <Button type="button" variant="outline" onClick={onReset} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              Importar otro archivo
            </Button>
            <Button type="button" onClick={onGoToHistory} className="gap-2">
              <History className="h-4 w-4" />
              Ver en historial
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

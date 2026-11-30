import { CheckCircle2, History, Loader2, RotateCcw, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Button } from '@/shared/components/Button';
import { formatDateTime } from '@/shared/utils/formatters';
import type { ImportResult } from '../types';

interface ImportStepConfirmProps {
  progress: number;
  isUploading: boolean;
  error: string | null;
  result: ImportResult | null;
  onGoToHistory: () => void;
  onReset: () => void;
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
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-2 text-ink-secondary">
              {isUploading && <Loader2 className="h-3.5 w-3.5 animate-spin text-hydro" />}
              {isUploading ? 'Importando registros…' : error ? 'Error' : 'Completado'}
            </span>
            <span className="tabular-nums text-ink-primary">{progress}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full bg-brand-secondary transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-[#DC2626] bg-status-error-bg p-4 text-sm text-status-error"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && !isUploading && (
          <div className="space-y-4 rounded-md border border-[#16A34A] bg-status-success-bg p-5">
            <div className="flex items-center gap-2.5 text-status-success">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-sm font-bold">
                  {result.importadas} eventos importados correctamente
                </p>
                <p className="text-xs opacity-90">
                  Fecha de carga: {formatDateTime(result.fechaImportacion)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded border border-border-subtle bg-surface-card p-3">
                <p className="text-lg font-extrabold text-ink-primary">{result.totalProcesadas}</p>
                <p className="text-[11px] text-ink-secondary">Procesadas</p>
              </div>
              <div className="rounded border border-border-subtle bg-surface-card p-3">
                <p className="text-lg font-extrabold text-status-success">{result.importadas}</p>
                <p className="text-[11px] text-ink-secondary">Importadas</p>
              </div>
              <div className="rounded border border-border-subtle bg-surface-card p-3">
                <p className="text-lg font-extrabold text-status-warning">{result.omitidas}</p>
                <p className="text-[11px] text-ink-secondary">Omitidas</p>
              </div>
            </div>
          </div>
        )}

        {!isUploading && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-light pt-4">
            <Button variant="outline" onClick={onReset}>
              <RotateCcw className="h-4 w-4" />
              Importar otro archivo
            </Button>
            <Button variant="primary" onClick={onGoToHistory}>
              <History className="h-4 w-4" />
              Ver en historial
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

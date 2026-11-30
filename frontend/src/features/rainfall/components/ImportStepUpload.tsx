import { useRef, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Button } from '@/shared/components/Button';
import { Badge } from '@/shared/components/Badge';
import { cn } from '@/shared/utils/cn';
import { formatNumber } from '@/shared/utils/formatters';
import { downloadCsvTemplate } from '../lib/importParser';

interface ImportStepUploadProps {
  disabled: boolean;
  isParsing: boolean;
  parseError: string | null;
  selectedFile: File | null;
  detectedRowsCount: number;
  detectedHeadersCount: number;
  onFileSelected: (file: File) => void;
  onNext: () => void;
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
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isParsing) return;
    const file = e.dataTransfer.files[0];
    if (file) onFileSelected(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  const canProceed = !!selectedFile && !isParsing && !parseError && detectedRowsCount > 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="h-4 w-4 text-hydro" />
              Paso 1 · Subir archivo de eventos de lluvia
            </CardTitle>
            <CardDescription className="mt-1">
              Formatos aceptados: <code className="text-xs">.csv</code>,{' '}
              <code className="text-xs">.xlsx</code>, <code className="text-xs">.xls</code> (máx. 10 MB)
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={downloadCsvTemplate}>
            <Download className="h-4 w-4 text-hydro" />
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
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onClick={() => !disabled && !isParsing && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled && !isParsing) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            'rounded-md border-2 border-dashed p-10 text-center transition-colors',
            disabled
              ? 'cursor-not-allowed border-border-subtle opacity-60'
              : isDragging
                ? 'cursor-pointer border-hydro bg-hydro-tint'
                : 'cursor-pointer border-border-interactive hover:border-hydro hover:bg-hydro-tint/60',
          )}
        >
          <div className="mb-3 flex justify-center gap-4">
            <FileSpreadsheet className="h-10 w-10 text-brand-secondary opacity-85" />
            <FileText className="h-10 w-10 text-hydro opacity-85" />
          </div>
          <p className="text-sm font-semibold text-ink-primary">
            {isParsing
              ? 'Leyendo y analizando archivo…'
              : 'Arrastra tu archivo aquí o haz clic para seleccionarlo'}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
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
          <div className="flex items-center gap-2 text-sm text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin text-hydro" />
            Procesando archivo en el navegador…
          </div>
        )}

        {parseError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-[#DC2626] bg-status-error-bg px-4 py-3 text-sm text-status-error"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}

        {canProceed && selectedFile && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#16A34A] bg-status-success-bg px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-primary">{selectedFile.name}</p>
                <p className="text-xs text-ink-secondary">
                  {formatNumber(selectedFile.size / 1024, 1)} KB · {detectedHeadersCount} columnas ·{' '}
                  {detectedRowsCount} filas detectadas
                </p>
              </div>
            </div>
            <Badge variant="success">Listo para mapear</Badge>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="primary" onClick={onNext} disabled={!canProceed || disabled}>
            Continuar a mapeo
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

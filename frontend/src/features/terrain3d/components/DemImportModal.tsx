import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Info } from 'lucide-react';
import { Modal } from '@/shared/components/Modal';
import { Button } from '@/shared/components/Button';
import { Badge } from '@/shared/components/Badge';
import type { Parcel } from '@/shared/types/domain.types';
import type { DemFileValidationResult } from '@/features/terrain3d/types/terrain.types';
import { terrainService } from '@/features/terrain3d/services/terrainService';

interface DemImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parcel: Parcel;
  onValidated: (result: DemFileValidationResult) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DemImportModal({
  open,
  onOpenChange,
  parcel,
  onValidated,
}: DemImportModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<DemFileValidationResult | null>(null);
  const [validating, setValidating] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setValidating(true);
    try {
      const validation = await terrainService.validateDemFileLocally(file);
      setResult(validation);
      if (validation.valid) {
        onValidated(validation);
      }
    } finally {
      setValidating(false);
    }
  }

  function handleReset() {
    setResult(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Carga y validación local de archivo DEM"
      description={`Parcela seleccionada: ${parcel.name} (${parcel.referenceCode})`}
      maxWidthClass="max-w-[600px]"
      footer={
        <>
          {result && (
            <Button variant="outline" size="sm" onClick={handleReset}>
              Limpiar selección
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={() => onOpenChange(false)}>
            Entendido
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Aviso explícito de alcance: validación local vs procesamiento real en backend */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded border border-hydro bg-hydro-tint/50 p-3 text-xs leading-relaxed text-ink-primary"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-hydro" aria-hidden="true" />
          <div>
            <strong className="font-bold">Distinción de alcance técnico:</strong> esta interfaz
            realiza únicamente <strong>validación local de formato y tamaño</strong> en el
            navegador. El procesamiento geoespacial real (lectura de bandas GeoTIFF, reproyección
            CRS, recorte a la parcela, extracción de resolución/NoData y cálculo hidrológico) será
            ejecutado por el backend cuando se integre.
          </div>
        </div>

        {/* Selector de archivo */}
        <div className="rounded-md border-2 border-dashed border-border-interactive bg-surface-bg p-5 text-center">
          <FileUp className="mx-auto h-8 w-8 text-brand-forest" aria-hidden="true" />
          <p className="mt-2 text-sm font-bold text-ink-primary">
            Selecciona un archivo DEM para validar formato localmente
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Extensiones aceptadas para validación previa:{' '}
            <span className="font-mono font-semibold text-ink-primary">
              .tif, .tiff, .asc, .dem, .hgt, .geojson, .json
            </span>{' '}
            (máx. 150 MB).
          </p>
          <div className="mt-3">
            <label htmlFor="dem-file-upload-input" className="sr-only">
              Seleccionar archivo DEM local para validación de formato
            </label>
            <input
              ref={inputRef}
              id="dem-file-upload-input"
              data-testid="dem-file-upload-input"
              type="file"
              accept=".tif,.tiff,.asc,.dem,.hgt,.geojson,.json"
              aria-label="Seleccionar archivo DEM local para validación de formato"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
            <Button
              variant="outline"
              size="sm"
              disabled={validating}
              onClick={() => inputRef.current?.click()}
            >
              {validating ? 'Validando archivo...' : 'Seleccionar archivo local'}
            </Button>
          </div>
        </div>

        {/* Resultado estrictamente factual (cero metadatos inventados) */}
        {result && (
          <div
            data-testid="dem-validation-result"
            className="rounded-md border border-border-subtle bg-surface-card p-3.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-light pb-2.5">
              <div className="flex items-center gap-2">
                {result.valid ? (
                  <CheckCircle2 className="h-4 w-4 text-status-success" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-status-error" aria-hidden="true" />
                )}
                <span className="font-bold text-ink-primary">
                  {result.valid
                    ? 'Formato validado localmente (pendiente de procesamiento backend)'
                    : 'Archivo rechazado por validación local'}
                </span>
              </div>
              <Badge variant={result.valid ? 'warning' : 'error'}>
                {result.valid ? 'Sin procesar en servidor' : 'Formato inválido'}
              </Badge>
            </div>

            {/* Datos exclusivamente observables del objeto File */}
            <dl className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded bg-surface-bg px-2.5 py-1.5">
                <dt className="text-[11px] font-semibold text-ink-secondary">Nombre de archivo</dt>
                <dd className="mt-0.5 break-all font-mono font-bold text-ink-primary">
                  {result.fileName}
                </dd>
              </div>
              <div className="rounded bg-surface-bg px-2.5 py-1.5">
                <dt className="text-[11px] font-semibold text-ink-secondary">Tamaño real</dt>
                <dd className="mt-0.5 font-mono font-bold text-ink-primary">
                  {formatBytes(result.fileSizeBytes)}
                </dd>
              </div>
              <div className="rounded bg-surface-bg px-2.5 py-1.5">
                <dt className="text-[11px] font-semibold text-ink-secondary">Extensión detectada</dt>
                <dd className="mt-0.5 font-mono font-bold text-ink-primary">
                  {result.extension} — {result.detectedFormatLabel}
                </dd>
              </div>
              <div className="rounded bg-surface-bg px-2.5 py-1.5">
                <dt className="text-[11px] font-semibold text-ink-secondary">
                  Metadatos geoespaciales (CRS / resolución)
                </dt>
                <dd className="mt-0.5 font-semibold text-ink-secondary">
                  No extraídos (requiere procesamiento en backend)
                </dd>
              </div>
            </dl>

            {result.errors.length > 0 && (
              <ul className="mt-3 space-y-1 rounded border border-[#DC2626] bg-status-error-bg p-2.5 text-status-error">
                {result.errors.map((err) => (
                  <li key={err} className="font-semibold">
                    • {err}
                  </li>
                ))}
              </ul>
            )}

            {result.warnings.length > 0 && (
              <ul className="mt-3 space-y-1 rounded border border-[#D97706] bg-status-warning-bg p-2.5 text-status-warning">
                {result.warnings.map((warn) => (
                  <li key={warn}>• {warn}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

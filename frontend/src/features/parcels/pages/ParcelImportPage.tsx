import { useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileUp, XCircle } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { FormField, Input } from '@/shared/components/FormControls';
import { DemoModeBanner } from '@/shared/components/StateFeedback';
import { useCreateParcelMutation } from '@/features/parcels/hooks/useParcels';
import { useUiStore } from '@/shared/stores/useUiStore';
import { parseGeographicFile, type ParsedImportResult } from '@/shared/utils/fileImport';

export function ParcelImportPage() {
  const navigate = useNavigate();
  const createMutation = useCreateParcelMutation();
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const addToast = useUiStore((s) => s.addToast);

  const [parsed, setParsed] = useState<ParsedImportResult | null>(null);
  const [parcelName, setParcelName] = useState('');
  const [elevation, setElevation] = useState('0');
  const [isReading, setIsReading] = useState(false);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsReading(true);
    try {
      const result = await parseGeographicFile(file);
      setParsed(result);
      setParcelName(result.suggestedName);
      setElevation(String(result.averageElevationMsl || 0));
    } finally {
      setIsReading(false);
    }
  }

  async function handleConfirmImport() {
    if (!parsed || !parsed.valid || !parsed.geometry || !parsed.center) return;
    try {
      const created = await createMutation.mutateAsync({
        name: parcelName.trim() || parsed.suggestedName,
        municipality: 'Importado localmente',
        region: 'Chiapas, México (importación local)',
        elevationMsl: Number(elevation) || 0,
        areaHa: parsed.areaHa,
        areaM2: parsed.areaM2,
        description: `Importado desde ${parsed.fileName} (${parsed.format.toUpperCase()}) en modo demostración.`,
        center: parsed.center,
        geometry: parsed.geometry,
        provenance: 'estimated',
      });
      setActiveParcelId(created.id);
      addToast(
        `Parcela "${created.name}" incorporada al adaptador local (sin persistencia en PostgreSQL aún).`,
        'success',
      );
      navigate('/parcels');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'No se pudo completar la importación.', 'error');
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[960px] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-ink-primary">
              Importación de archivos geográficos
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Lectura real y validación local de coordenadas desde archivos CSV, Excel (.xlsx) o
              GeoJSON (.geojson).
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate('/parcels')}>
            Volver al explorador 2D
          </Button>
        </div>

        <DemoModeBanner message="La lectura y validación del archivo es real en el navegador; al confirmar se almacena temporalmente en el adaptador mock local." />

        <div className="rounded-md border border-border-subtle bg-surface-card p-6">
          <label
            htmlFor="geo-file-input"
            className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-border-interactive bg-surface-bg px-6 py-8 text-center transition-colors hover:border-brand-forest hover:bg-brand-tint/40"
          >
            <FileUp className="mb-2.5 h-9 w-9 text-hydro" aria-hidden="true" />
            <span className="text-base font-bold text-ink-primary">
              {isReading ? 'Procesando archivo...' : 'Seleccionar archivo CSV, Excel (.xlsx) o GeoJSON'}
            </span>
            <span className="mt-1 text-[13px] text-ink-secondary">
              Para CSV/Excel usa columnas <code>latitud</code>, <code>longitud</code> y opcionalmente{' '}
              <code>elevacion</code>.
            </span>
            <input
              id="geo-file-input"
              type="file"
              accept=".csv,.xlsx,.xls,.geojson,.json"
              onChange={(e) => void handleFileSelect(e)}
              className="sr-only"
            />
          </label>

          {parsed && (
            <div className="mt-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-light bg-surface-bg px-4 py-3">
                <div className="flex items-center gap-2">
                  {parsed.valid ? (
                    <CheckCircle2 className="h-5 w-5 text-status-success" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-5 w-5 text-status-error" aria-hidden="true" />
                  )}
                  <span className="font-mono text-sm font-bold text-ink-primary">
                    {parsed.fileName}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="neutral">{parsed.format.toUpperCase()}</Badge>
                  <Badge variant={parsed.valid ? 'success' : 'error'}>
                    {parsed.valid ? `Válido · ${parsed.areaHa} ha aprox.` : `${parsed.errors.length} error(es)`}
                  </Badge>
                </div>
              </div>

              {parsed.errors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-md border border-[#DC2626] bg-status-error-bg p-4 text-sm text-status-error"
                >
                  <div className="font-bold">Errores detectados en el archivo:</div>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {parsed.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {parsed.rows.length > 0 && (
                <div>
                  <h2 className="mb-2 text-base font-bold text-ink-primary">
                    Previsualización de vértices ({parsed.rows.length})
                  </h2>
                  <div className="max-h-64 overflow-auto rounded border border-border-subtle">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-border-subtle bg-surface-bg text-xs uppercase">
                          <th className="px-3 py-2 font-bold">Fila / Vértice</th>
                          <th className="px-3 py-2 font-bold">Latitud</th>
                          <th className="px-3 py-2 font-bold">Longitud</th>
                          <th className="px-3 py-2 font-bold">Elevación (m.s.n.m.)</th>
                          <th className="px-3 py-2 font-bold">Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsed.rows.map((r) => (
                          <tr
                            key={r.rowNumber}
                            className={
                              r.error ? 'border-b border-border-light bg-status-error-bg/60' : 'border-b border-border-light'
                            }
                          >
                            <td className="px-3 py-2 font-mono">{r.rowNumber}</td>
                            <td className="px-3 py-2 font-mono">{r.lat ?? '—'}</td>
                            <td className="px-3 py-2 font-mono">{r.lng ?? '—'}</td>
                            <td className="px-3 py-2 font-mono">{r.elevationMsl ?? '—'}</td>
                            <td className="px-3 py-2 text-xs">
                              {r.error ? (
                                <span className="font-semibold text-status-error">{r.error}</span>
                              ) : (
                                <span className="font-semibold text-status-success">Válido</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {parsed.valid && (
                <div className="grid grid-cols-1 gap-4 rounded-md border border-border-light bg-surface-bg p-4 sm:grid-cols-2">
                  <FormField label="Nombre para la parcela importada" htmlFor="import-parcel-name" required>
                    <Input
                      id="import-parcel-name"
                      value={parcelName}
                      onChange={(e) => setParcelName(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Elevación de referencia" htmlFor="import-parcel-elev">
                    <Input
                      id="import-parcel-elev"
                      type="number"
                      unit="m.s.n.m."
                      value={elevation}
                      onChange={(e) => setElevation(e.target.value)}
                    />
                  </FormField>
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-border-light pt-4">
                <Button variant="outline" onClick={() => setParsed(null)}>
                  Limpiar selección
                </Button>
                <Button
                  variant="primary"
                  disabled={!parsed.valid || createMutation.isPending}
                  onClick={() => void handleConfirmImport()}
                >
                  Confirmar importación (adaptador local)
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/shared/hooks/useUserRole';
import { useUiStore } from '@/shared/stores/useUiStore';
import { ReadOnlyNotice } from '@/shared/components/ReadOnlyNotice';
import { DemoModeBanner } from '@/shared/components/StateFeedback';
import { useStations, useImportRainfallEvents } from '../hooks/useStations';
import { autoSuggestMapping, parseRainfallFile, validateImportRows } from '../lib/importParser';
import { ImportStepper } from '../components/ImportStepper';
import { ImportStepUpload } from '../components/ImportStepUpload';
import { ImportStepMapping } from '../components/ImportStepMapping';
import { ImportStepPreview } from '../components/ImportStepPreview';
import { ImportStepConfirm } from '../components/ImportStepConfirm';
import type { ColumnMapping, ImportResult, RawImportRow, SystemImportField } from '../types';

const EMPTY_MAPPING: ColumnMapping = {
  estacion_codigo: '',
  fecha_inicio: '',
  fecha_fin: '',
  precipitacion_mm: '',
  intensidad_mm_h: '',
};

export function ImportarPage() {
  const navigate = useNavigate();
  const { role, canWrite } = useUserRole();
  const addToast = useUiStore((s) => s.addToast);
  const { data: estaciones = [] } = useStations();
  const importMutation = useImportRainfallEvents();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<RawImportRow[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [mapping, setMapping] = useState<ColumnMapping>(EMPTY_MAPPING);
  const [onlyValid, setOnlyValid] = useState(true);

  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const validatedRows = useMemo(() => {
    if (step < 3 || rawRows.length === 0) return [];
    return validateImportRows(rawRows, mapping, estaciones);
  }, [step, rawRows, mapping, estaciones]);

  useEffect(() => {
    if (!importMutation.isPending) return;
    setProgress(15);
    const timer = setInterval(() => {
      setProgress((prev) => (prev < 90 ? prev + 15 : prev));
    }, 180);
    return () => clearInterval(timer);
  }, [importMutation.isPending]);

  const handleFileSelected = async (file: File) => {
    setSelectedFile(file);
    setParseError(null);
    setIsParsing(true);
    try {
      const parsed = await parseRainfallFile(file);
      setHeaders(parsed.headers);
      setRawRows(parsed.rows);
      setMapping(autoSuggestMapping(parsed.headers));
      addToast(
        `Archivo leído: ${parsed.rows.length} filas y ${parsed.headers.length} columnas detectadas.`,
        'success',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo leer el archivo.';
      setHeaders([]);
      setRawRows([]);
      setParseError(msg);
      addToast(msg, 'error');
    } finally {
      setIsParsing(false);
    }
  };

  const handleChangeMapping = (field: SystemImportField, header: string) => {
    setMapping((prev) => ({ ...prev, [field]: header }));
  };

  const handleAutoSuggest = () => {
    setMapping(autoSuggestMapping(headers));
    addToast('Columnas auto-sugeridas por nombre.', 'info');
  };

  const handleConfirmImport = async () => {
    setStep(4);
    setUploadError(null);
    setImportResult(null);
    setProgress(10);

    const rowsToSend = onlyValid ? validatedRows.filter((r) => r.isValid) : validatedRows;

    try {
      const res = await importMutation.mutateAsync({
        rows: rowsToSend,
        totalProcesadas: validatedRows.length,
      });
      setProgress(100);
      setImportResult(res);
      addToast(
        `${res.importadas} eventos importados${res.omitidas > 0 ? ` (${res.omitidas} omitidas)` : ''}.`,
        'success',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al importar eventos.';
      setUploadError(msg);
      addToast(msg, 'error');
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedFile(null);
    setHeaders([]);
    setRawRows([]);
    setParseError(null);
    setMapping(EMPTY_MAPPING);
    setOnlyValid(true);
    setProgress(0);
    setUploadError(null);
    setImportResult(null);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1120px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
            Importar Datos de Lluvia
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Carga masiva de eventos desde CSV o Excel · RF-04
          </p>
        </div>

        <DemoModeBanner />

        {!canWrite && <ReadOnlyNotice role={role} actionLabel="importar archivos de lluvia" />}

        <ImportStepper currentStep={step} />

        <div className={!canWrite ? 'pointer-events-none select-none opacity-65' : undefined}>
          {step === 1 && (
            <ImportStepUpload
              disabled={!canWrite}
              isParsing={isParsing}
              parseError={parseError}
              selectedFile={selectedFile}
              detectedRowsCount={rawRows.length}
              detectedHeadersCount={headers.length}
              onFileSelected={(f) => void handleFileSelected(f)}
              onNext={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <ImportStepMapping
              headers={headers}
              sampleRow={rawRows[0]}
              mapping={mapping}
              onChangeMapping={handleChangeMapping}
              onAutoSuggest={handleAutoSuggest}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          )}

          {step === 3 && (
            <ImportStepPreview
              rows={validatedRows}
              onlyValid={onlyValid}
              onToggleOnlyValid={setOnlyValid}
              onBack={() => setStep(2)}
              onConfirm={() => void handleConfirmImport()}
              disabled={!canWrite || importMutation.isPending}
            />
          )}

          {step === 4 && (
            <ImportStepConfirm
              progress={progress}
              isUploading={importMutation.isPending}
              error={uploadError}
              result={importResult}
              onGoToHistory={() => navigate('/lluvias/historial')}
              onReset={handleReset}
            />
          )}
        </div>
      </div>
    </div>
  );
}

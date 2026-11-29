import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { toast } from 'sonner'
import { useRole } from '@/shared/hooks/useRole'
import { useStations, useImportRainfallEvents } from '../hooks/useStations'
import {
  autoSuggestMapping,
  parseRainfallFile,
  validateImportRows,
} from '../lib/importParser'
import { ImportStepper } from '../components/ImportStepper'
import { ImportStepUpload } from '../components/ImportStepUpload'
import { ImportStepMapping } from '../components/ImportStepMapping'
import { ImportStepPreview } from '../components/ImportStepPreview'
import { ImportStepConfirm } from '../components/ImportStepConfirm'
import type {
  ColumnMapping,
  ImportResult,
  RawImportRow,
  SystemImportField,
} from '../types'

const EMPTY_MAPPING: ColumnMapping = {
  estacion_codigo: '',
  fecha_inicio: '',
  fecha_fin: '',
  precipitacion_mm: '',
  intensidad_mm_h: '',
}

export function ImportarPage() {
  const navigate = useNavigate()
  const { role, canWrite } = useRole()
  const { data: estaciones = [] } = useStations()
  const importMutation = useImportRainfallEvents()

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [headers, setHeaders] = useState<string[]>([])
  const [rawRows, setRawRows] = useState<RawImportRow[]>([])
  const [isParsing, setIsParsing] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)

  const [mapping, setMapping] = useState<ColumnMapping>(EMPTY_MAPPING)
  const [onlyValid, setOnlyValid] = useState(true)

  const [progress, setProgress] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)

  const validatedRows = useMemo(() => {
    if (step < 3 || rawRows.length === 0) return []
    return validateImportRows(rawRows, mapping, estaciones)
  }, [step, rawRows, mapping, estaciones])

  // Simular avance de barra de progreso durante la mutación
  useEffect(() => {
    if (!importMutation.isPending) return
    setProgress(15)
    const timer = setInterval(() => {
      setProgress((prev) => (prev < 90 ? prev + 15 : prev))
    }, 180)
    return () => clearInterval(timer)
  }, [importMutation.isPending])

  const handleFileSelected = async (file: File) => {
    setSelectedFile(file)
    setParseError(null)
    setIsParsing(true)
    try {
      const parsed = await parseRainfallFile(file)
      setHeaders(parsed.headers)
      setRawRows(parsed.rows)
      setMapping(autoSuggestMapping(parsed.headers))
      toast.success('Archivo leído correctamente', {
        description: `${parsed.rows.length} filas y ${parsed.headers.length} columnas detectadas.`,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo leer el archivo.'
      setHeaders([])
      setRawRows([])
      setParseError(msg)
      toast.error('Error al leer archivo', { description: msg })
    } finally {
      setIsParsing(false)
    }
  }

  const handleChangeMapping = (field: SystemImportField, header: string) => {
    setMapping((prev) => ({ ...prev, [field]: header }))
  }

  const handleAutoSuggest = () => {
    setMapping(autoSuggestMapping(headers))
    toast.info('Columnas auto-sugeridas por nombre')
  }

  const handleConfirmImport = async () => {
    setStep(4)
    setUploadError(null)
    setImportResult(null)
    setProgress(10)

    const rowsToSend = onlyValid
      ? validatedRows.filter((r) => r.isValid)
      : validatedRows

    try {
      const res = await importMutation.mutateAsync({
        rows: rowsToSend,
        totalProcesadas: validatedRows.length,
      })
      setProgress(100)
      setImportResult(res)
      toast.success(`${res.importadas} eventos importados`, {
        description:
          res.omitidas > 0
            ? `${res.omitidas} filas con error fueron omitidas.`
            : 'Todos los registros se guardaron como datos medidos.',
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al importar eventos.'
      setUploadError(msg)
      toast.error('Error en la importación', { description: msg })
    }
  }

  const handleReset = () => {
    setStep(1)
    setSelectedFile(null)
    setHeaders([])
    setRawRows([])
    setParseError(null)
    setMapping(EMPTY_MAPPING)
    setOnlyValid(true)
    setProgress(0)
    setUploadError(null)
    setImportResult(null)
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Importar Datos de Lluvia
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Carga masiva de eventos desde CSV o Excel · RF-04
        </p>
      </div>

      {!canWrite && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200"
        >
          <Lock className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Modo solo lectura (rol: {role})</p>
            <p className="text-xs mt-0.5 opacity-90">
              Tu perfil actual no tiene permisos para importar archivos. Contacta a un técnico o
              administrador.
            </p>
          </div>
        </div>
      )}

      <ImportStepper currentStep={step} />

      <div className={!canWrite ? 'opacity-65 pointer-events-none select-none' : undefined}>
        {step === 1 && (
          <ImportStepUpload
            disabled={!canWrite}
            isParsing={isParsing}
            parseError={parseError}
            selectedFile={selectedFile}
            detectedRowsCount={rawRows.length}
            detectedHeadersCount={headers.length}
            onFileSelected={handleFileSelected}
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
            onConfirm={handleConfirmImport}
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
  )
}

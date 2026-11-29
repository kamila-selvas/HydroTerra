import { Upload, FileSpreadsheet, FileText, AlertTriangle } from 'lucide-react'
import { useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { useRole } from '@/shared/hooks/useRole'

type FileStatus = 'idle' | 'reading' | 'preview' | 'uploading' | 'done' | 'error'

export function ImportarPage() {
  const { canWrite } = useRole()
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<FileStatus>('idle')
  const [fileName, setFileName] = useState<string | null>(null)
  const [rowCount, setRowCount] = useState(0)

  const handleFile = (file: File) => {
    setFileName(file.name)
    setStatus('reading')
    setTimeout(() => {
      setRowCount(Math.floor(80 + Math.random() * 200))
      setStatus('preview')
    }, 800)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  const handleImport = () => {
    setStatus('uploading')
    setTimeout(() => setStatus('done'), 1200)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Importar Datos de Lluvia
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Carga masiva desde CSV o Excel · RF-04
        </p>
      </div>

      {!canWrite && (
        <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Tu rol no tiene permisos para importar datos. Contacta a un técnico o administrador.
        </div>
      )}

      {/* Drop zone */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Upload className="h-4 w-4" /> Cargar archivo
          </CardTitle>
          <CardDescription>Formatos aceptados: CSV, XLS, XLSX (máx. 10 MB)</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => canWrite && inputRef.current?.click()}
            className={`
              border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors
              ${canWrite
                ? 'border-blue-200 hover:border-primary hover:bg-blue-50 dark:hover:bg-blue-900/10'
                : 'border-gray-200 opacity-60 cursor-not-allowed'
              }
            `}
          >
            <div className="flex justify-center gap-4 mb-3">
              <FileSpreadsheet className="h-10 w-10 text-green-500 opacity-70" />
              <FileText className="h-10 w-10 text-blue-400 opacity-70" />
            </div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {status === 'idle' ? 'Arrastra tu archivo aquí o haz clic para seleccionar' : fileName}
            </p>
            <p className="text-xs text-muted-foreground mt-1">CSV · XLS · XLSX</p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xls,.xlsx"
            className="hidden"
            onChange={handleInputChange}
            disabled={!canWrite}
          />

          {/* Estado */}
          {status === 'reading' && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
              <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              Leyendo archivo…
            </div>
          )}
          {status === 'preview' && (
            <div className="mt-4 rounded-md border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{fileName}</span>
                <Badge variant="medido">{rowCount} filas detectadas</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Vista previa disponible. Revisa la estructura antes de importar.
              </p>
              <div className="overflow-x-auto rounded border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr>
                      {['fecha', 'estacion_id', 'precipitacion_mm', 'intensidad_mmh', 'fuente'].map((col) => (
                        <th key={col} className="px-3 py-2 text-left font-medium text-muted-foreground">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i} className="border-t">
                        <td className="px-3 py-1.5">{`${15 + i}/09/2024`}</td>
                        <td className="px-3 py-1.5">CHIS-00{i + 1}</td>
                        <td className="px-3 py-1.5">{(10 + i * 5.3).toFixed(1)}</td>
                        <td className="px-3 py-1.5">{(5 + i * 2.1).toFixed(1)}</td>
                        <td className="px-3 py-1.5">medido</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button onClick={handleImport} disabled={!canWrite} size="sm">
                Confirmar importación
              </Button>
            </div>
          )}
          {status === 'uploading' && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
              <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              Importando registros…
            </div>
          )}
          {status === 'done' && (
            <div className="mt-4 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              ✓ {rowCount} registros importados correctamente.
            </div>
          )}
          {status === 'error' && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              ✗ Error al importar. Revisa el formato del archivo.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plantillas */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Plantillas de importación</CardTitle>
          <CardDescription>Descarga la plantilla correspondiente para evitar errores de formato.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" className="gap-2">
            <FileSpreadsheet className="h-4 w-4 text-green-600" />
            Plantilla Excel (.xlsx)
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <FileText className="h-4 w-4 text-blue-500" />
            Plantilla CSV
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

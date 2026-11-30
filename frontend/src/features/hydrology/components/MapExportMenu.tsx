import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileImage, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import { useUiStore } from '@/shared/stores/useUiStore';
import { exportMapAsPdf, exportMapAsPng, type MapExportOptions } from '../lib/mapExport';

interface MapExportMenuProps {
  disabled?: boolean;
  getExportOptions: () => MapExportOptions | null;
}

/**
 * Botón desplegable "Exportar mapa" (PNG con leyenda y PDF con jsPDF).
 * Disponible para todos los roles autenticados.
 */
export function MapExportMenu({ disabled, getExportOptions }: MapExportMenuProps) {
  const addToast = useUiStore((s) => s.addToast);
  const [open, setOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'png' | 'pdf' | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleExport = async (format: 'png' | 'pdf') => {
    setOpen(false);
    const options = getExportOptions();
    if (!options) {
      addToast('No hay un mapa cargado para exportar todavía.', 'warning');
      return;
    }

    setExportingFormat(format);
    try {
      if (format === 'png') {
        await exportMapAsPng(options);
        addToast('Mapa exportado en formato PNG con leyenda.', 'success');
      } else {
        await exportMapAsPdf(options);
        addToast('Reporte de mapa exportado en formato PDF.', 'success');
      }
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Ocurrió un error al exportar el mapa.',
        'error',
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const isBusy = exportingFormat !== null;

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <Button
        type="button"
        variant="hydro"
        size="sm"
        disabled={disabled || isBusy}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {isBusy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Exportando {exportingFormat?.toUpperCase()}...
          </>
        ) : (
          <>
            <Download className="h-4 w-4" aria-hidden="true" />
            Exportar mapa
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </>
        )}
      </Button>

      {open && (
        <div
          role="menu"
          aria-label="Formatos de exportación del mapa"
          className="absolute right-0 z-40 mt-1.5 w-60 rounded-md border border-border-subtle bg-surface-card p-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleExport('png')}
            className="flex w-full items-start gap-2.5 rounded px-3 py-2 text-left text-xs transition-colors hover:bg-surface-subtle"
          >
            <FileImage className="mt-0.5 h-4 w-4 shrink-0 text-hydro" aria-hidden="true" />
            <div>
              <div className="font-bold text-ink-primary">Descargar PNG</div>
              <div className="text-[11px] text-ink-secondary">
                Imagen del mapa con leyenda y aviso
              </div>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => void handleExport('pdf')}
            className="flex w-full items-start gap-2.5 rounded px-3 py-2 text-left text-xs transition-colors hover:bg-surface-subtle"
          >
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" aria-hidden="true" />
            <div>
              <div className="font-bold text-ink-primary">Descargar PDF</div>
              <div className="text-[11px] text-ink-secondary">
                Ficha A4 con mapa, leyenda y estadísticas
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}

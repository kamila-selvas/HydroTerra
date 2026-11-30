import { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  History,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/Card';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { Select } from '@/shared/components/FormControls';
import { EmptyState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { formatDateTime, formatNumber } from '@/shared/utils/formatters';
import type { EventoLluvia } from '../types';

interface HistoryTableProps {
  eventos: EventoLluvia[];
  isLoading: boolean;
  canWrite: boolean;
  onEdit: (evento: EventoLluvia) => void;
  onDelete: (evento: EventoLluvia) => void;
}

const ch = createColumnHelper<EventoLluvia>();

export function HistoryTable({
  eventos,
  isLoading,
  canWrite,
  onEdit,
  onDelete,
}: HistoryTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'fechaInicio', desc: true }]);

  const columns = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const base: ColumnDef<EventoLluvia, any>[] = [
      ch.accessor('estacionNombre', {
        header: 'Estación',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div>
              <p className="font-semibold leading-tight text-ink-primary">{info.getValue()}</p>
              {row.parcelaNombre && (
                <p className="mt-0.5 text-xs text-ink-secondary">{row.parcelaNombre}</p>
              )}
            </div>
          );
        },
      }),
      ch.accessor('fechaInicio', {
        header: 'Inicio',
        cell: (info) => (
          <span className="whitespace-nowrap text-xs text-ink-secondary">
            {formatDateTime(info.getValue())}
          </span>
        ),
      }),
      ch.accessor('fechaFin', {
        header: 'Fin',
        cell: (info) => (
          <span className="whitespace-nowrap text-xs text-ink-secondary">
            {formatDateTime(info.getValue())}
          </span>
        ),
      }),
      ch.accessor('duracion_h', {
        header: 'Duración (h)',
        cell: (info) => (
          <span className="block whitespace-nowrap text-right tabular-nums text-ink-primary">
            {formatNumber(info.getValue(), 2)} h
          </span>
        ),
      }),
      ch.accessor('precipitacion_mm', {
        header: 'Precip. (mm)',
        cell: (info) => (
          <span className="block whitespace-nowrap text-right font-bold tabular-nums text-hydro">
            {formatNumber(info.getValue(), 1)} mm
          </span>
        ),
      }),
      ch.accessor('intensidadMax_mmh', {
        header: 'Int. máx. (mm/h)',
        cell: (info) => (
          <span className="block whitespace-nowrap text-right tabular-nums text-ink-primary">
            {formatNumber(info.getValue(), 1)} mm/h
          </span>
        ),
      }),
      ch.accessor('fuente', {
        header: 'Procedencia',
        cell: (info) => <ProvenanceBadge provenance={info.getValue()} isDemo={ENV_CONFIG.useMocks} />,
      }),
    ];

    if (canWrite) {
      base.push(
        ch.display({
          id: 'acciones',
          header: 'Acciones',
          cell: (info) => {
            const evt = info.row.original;
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Editar evento ${evt.id}`}
                  onClick={() => onEdit(evt)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-status-error hover:bg-status-error-bg hover:text-status-error"
                  aria-label={`Eliminar evento ${evt.id}`}
                  onClick={() => onDelete(evt)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          },
        }),
      );
    }

    return base;
  }, [canWrite, onEdit, onDelete]);

  const table = useReactTable({
    data: eventos,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4 text-hydro" />
            Eventos de lluvia registrados
          </CardTitle>
          {!isLoading && (
            <span className="text-xs font-medium text-ink-secondary">
              {eventos.length} evento{eventos.length === 1 ? '' : 's'} encontrado
              {eventos.length === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4">
            <LoadingSkeleton rows={6} />
          </div>
        ) : eventos.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Sin eventos en el rango seleccionado"
              description="Ajusta los filtros de estación, parcela o fechas para ver resultados."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  {table.getHeaderGroups().map((hg) => (
                    <tr key={hg.id} className="border-b border-border-light bg-surface-subtle">
                      {hg.headers.map((header) => {
                        const canSort = header.column.getCanSort();
                        const sorted = header.column.getIsSorted();
                        return (
                          <th
                            key={header.id}
                            className="whitespace-nowrap px-4 py-3 text-left text-xs font-bold text-ink-secondary"
                          >
                            {header.isPlaceholder ? null : canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="inline-flex select-none items-center gap-1 text-xs font-bold text-ink-secondary transition-colors hover:text-ink-primary"
                              >
                                {String(header.column.columnDef.header)}
                                {sorted === false ? (
                                  <ArrowUpDown className="h-3 w-3 opacity-50" />
                                ) : sorted === 'asc' ? (
                                  <ArrowUp className="h-3 w-3 text-hydro" />
                                ) : (
                                  <ArrowDown className="h-3 w-3 text-hydro" />
                                )}
                              </button>
                            ) : (
                              <span className="block text-right text-xs font-bold">
                                {String(header.column.columnDef.header)}
                              </span>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-border-light">
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-surface-subtle/60">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-2.5 align-middle">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-light px-4 py-3 text-xs text-ink-secondary">
              <div className="flex items-center gap-2">
                <span>Filas por página:</span>
                <Select
                  aria-label="Filas por página"
                  value={String(table.getState().pagination.pageSize)}
                  onChange={(e) => table.setPageSize(Number(e.target.value))}
                  className="min-h-[32px] w-20 py-1 text-xs"
                >
                  {[10, 20, 50].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex items-center gap-3">
                <span>
                  Página {table.getState().pagination.pageIndex + 1} de{' '}
                  {Math.max(table.getPageCount(), 1)}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    aria-label="Página anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                    aria-label="Página siguiente"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

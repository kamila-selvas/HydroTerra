import { useMemo, useState } from 'react'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  History,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { formatDateTime, formatNumber } from '@/shared/lib/utils'
import type { EventoLluvia } from '../types'

interface HistoryTableProps {
  eventos: EventoLluvia[]
  isLoading: boolean
  canWrite: boolean
  onEdit: (evento: EventoLluvia) => void
  onDelete: (evento: EventoLluvia) => void
}

const ch = createColumnHelper<EventoLluvia>()

export function HistoryTable({
  eventos,
  isLoading,
  canWrite,
  onEdit,
  onDelete,
}: HistoryTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'fechaInicio', desc: true },
  ])

  const columns = useMemo(() => {
    const base: ColumnDef<EventoLluvia, any>[] = [
      ch.accessor('estacionNombre', {
        header: 'Estación',
        cell: (info) => {
          const row = info.row.original
          return (
            <div>
              <p className="font-medium leading-tight">{info.getValue()}</p>
              {row.parcelaNombre && (
                <p className="text-xs text-muted-foreground mt-0.5">{row.parcelaNombre}</p>
              )}
            </div>
          )
        },
      }),
      ch.accessor('fechaInicio', {
        header: 'Inicio',
        cell: (info) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatDateTime(info.getValue())}
          </span>
        ),
      }),
      ch.accessor('fechaFin', {
        header: 'Fin',
        cell: (info) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatDateTime(info.getValue())}
          </span>
        ),
      }),
      ch.accessor('duracion_h', {
        header: 'Duración (h)',
        cell: (info) => (
          <span className="tabular-nums text-right block whitespace-nowrap">
            {formatNumber(info.getValue(), 2)} h
          </span>
        ),
      }),
      ch.accessor('precipitacion_mm', {
        header: 'Precip. (mm)',
        cell: (info) => (
          <span className="font-semibold tabular-nums text-right block whitespace-nowrap text-primary-700 dark:text-blue-400">
            {formatNumber(info.getValue(), 1)} mm
          </span>
        ),
      }),
      ch.accessor('intensidadMax_mmh', {
        header: 'Int. máx. (mm/h)',
        cell: (info) => (
          <span className="tabular-nums text-right block whitespace-nowrap">
            {formatNumber(info.getValue(), 1)} mm/h
          </span>
        ),
      }),
      ch.accessor('fuente', {
        header: 'Origen',
        cell: (info) => {
          const val = info.getValue()
          return (
            <Badge variant={val === 'medido' ? 'medido' : 'estimado'}>
              {val === 'medido' ? 'Medido' : 'Estimado por modelo'}
            </Badge>
          )
        },
      }),
    ]

    if (canWrite) {
      base.push(
        ch.display({
          id: 'acciones',
          header: 'Acciones',
          cell: (info) => {
            const evt = info.row.original
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  aria-label={`Editar evento ${evt.id}`}
                  onClick={() => onEdit(evt)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`Eliminar evento ${evt.id}`}
                  onClick={() => onDelete(evt)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )
          },
        }),
      )
    }

    return base
  }, [canWrite, onEdit, onDelete])

  const table = useReactTable({
    data: eventos,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
    },
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Eventos de lluvia registrados
          </CardTitle>
          {!isLoading && (
            <span className="text-xs text-muted-foreground">
              {eventos.length} evento{eventos.length === 1 ? '' : 's'} encontrado
              {eventos.length === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : eventos.length === 0 ? (
          <EmptyState
            title="Sin eventos en el rango seleccionado"
            description="Ajusta los filtros de estación, parcela o fechas para ver resultados."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  {table.getHeaderGroups().map((hg) => (
                    <tr key={hg.id} className="border-b bg-muted/40">
                      {hg.headers.map((header) => {
                        const canSort = header.column.getCanSort()
                        const sorted = header.column.getIsSorted()
                        return (
                          <th
                            key={header.id}
                            className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap"
                          >
                            {header.isPlaceholder ? null : canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors select-none"
                              >
                                {String(header.column.columnDef.header)}
                                {sorted === false ? (
                                  <ArrowUpDown className="h-3 w-3 opacity-50" />
                                ) : sorted === 'asc' ? (
                                  <ArrowUp className="h-3 w-3 text-primary" />
                                ) : (
                                  <ArrowDown className="h-3 w-3 text-primary" />
                                )}
                              </button>
                            ) : (
                              <span className="text-xs font-medium text-right block">
                                {String(header.column.columnDef.header)}
                              </span>
                            )}
                          </th>
                        )
                      })}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y">
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="hover:bg-muted/30 transition-colors">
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

            {/* Paginación */}
            <div className="flex items-center justify-between flex-wrap gap-3 px-4 py-3 border-t text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span>Filas por página:</span>
                <Select
                  aria-label="Filas por página"
                  value={String(table.getState().pagination.pageSize)}
                  onChange={(e) => table.setPageSize(Number(e.target.value))}
                  className="h-8 w-20 text-xs"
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
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    className="h-8 px-2"
                    aria-label="Página anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                    className="h-8 px-2"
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
  )
}

import { useMemo, useState } from 'react'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, History, PlusCircle, Check } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { formatDateTime, formatNumber } from '@/shared/lib/utils'
import type { SimulacionHistorial } from '../types'

interface SimulationHistoryTabProps {
  simulaciones: SimulacionHistorial[]
  isLoading: boolean
  isError: boolean
  selectedScenarioIds: string[]
  onRetry: () => void
  onAddToComparison: (sim: SimulacionHistorial) => void
}

const ch = createColumnHelper<SimulacionHistorial>()

export function SimulationHistoryTab({
  simulaciones,
  isLoading,
  isError,
  selectedScenarioIds,
  onRetry,
  onAddToComparison,
}: SimulationHistoryTabProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'fecha', desc: true }])

  const columns = useMemo<ColumnDef<SimulacionHistorial, any>[]>(
    () => [
      ch.accessor('fecha', {
        header: 'Fecha',
        cell: (info) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatDateTime(info.getValue())}
          </span>
        ),
      }),
      ch.accessor('parcelaNombre', {
        header: 'Parcela',
        cell: (info) => <span className="font-medium text-sm">{info.getValue()}</span>,
      }),
      ch.accessor('escenarioNombre', {
        header: 'Escenario',
        cell: (info) => {
          const row = info.row.original
          return (
            <div>
              <p className="font-medium text-sm leading-tight">{info.getValue()}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {formatNumber(row.precipitacion_mm, 1)} mm · {formatNumber(row.duracion_h, 1)} h ·{' '}
                {formatNumber(row.intensidad_mmh, 1)} mm/h
              </p>
            </div>
          )
        },
      }),
      ch.accessor('metodo', {
        header: 'Método',
        cell: (info) => (
          <Badge variant="outline" className="font-mono text-[11px]">
            {info.getValue()}
          </Badge>
        ),
      }),
      ch.accessor('laminaEscurrida_mm', {
        header: 'Escurrimiento Q',
        cell: (info) => {
          const row = info.row.original
          return (
            <div className="text-right tabular-nums">
              <p className="font-semibold text-sm">{formatNumber(info.getValue(), 2)} mm</p>
              <p className="text-[11px] text-muted-foreground">
                {formatNumber(row.volumenEscurrido_m3, 1)} m³
              </p>
            </div>
          )
        },
      }),
      ch.accessor('usuario', {
        header: 'Usuario',
        cell: (info) => <span className="text-xs text-muted-foreground">{info.getValue()}</span>,
      }),
      ch.display({
        id: 'origen',
        header: 'Origen',
        cell: () => <Badge variant="estimado">Estimado por modelo</Badge>,
      }),
      ch.display({
        id: 'accion',
        header: 'Acción',
        cell: (info) => {
          const sim = info.row.original
          const alreadyAdded = selectedScenarioIds.includes(sim.escenarioId)
          return (
            <div className="text-right">
              <Button
                type="button"
                size="sm"
                variant={alreadyAdded ? 'secondary' : 'outline'}
                disabled={alreadyAdded}
                onClick={() => onAddToComparison(sim)}
                className="gap-1.5 text-xs whitespace-nowrap"
              >
                {alreadyAdded ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    En comparación
                  </>
                ) : (
                  <>
                    <PlusCircle className="h-3.5 w-3.5 text-primary" />
                    Agregar a comparación
                  </>
                )}
              </Button>
            </div>
          )
        },
      }),
    ],
    [selectedScenarioIds, onAddToComparison],
  )

  const table = useReactTable({
    data: simulaciones,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <History className="h-4 w-4 text-primary" />
              Historial de simulaciones (RF-09.8)
            </CardTitle>
            <CardDescription className="mt-0.5">
              Simulaciones hidrológicas previas disponibles para integrar a la comparativa activa.
            </CardDescription>
          </div>
          <Badge variant="estimado">Estimado por modelo</Badge>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Error al cargar el historial de simulaciones"
            retry={onRetry}
          />
        ) : simulaciones.length === 0 ? (
          <EmptyState
            title="Sin simulaciones registradas"
            description="Ejecuta una simulación de escurrimiento para consultarla aquí."
          />
        ) : (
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
                              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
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
                            <span className="text-xs font-medium">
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
                      <td key={cell.id} className="px-4 py-3 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

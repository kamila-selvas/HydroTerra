import { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, History, PlusCircle, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/components/Card';
import { Badge, ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { ENV_CONFIG } from '@/shared/services/apiClient';
import { formatDateTime, formatNumber } from '@/shared/utils/formatters';
import type { SimulacionHistorial } from '../types';

interface SimulationHistoryTabProps {
  simulaciones: SimulacionHistorial[];
  isLoading: boolean;
  isError: boolean;
  selectedScenarioIds: string[];
  onRetry: () => void;
  onAddToComparison: (sim: SimulacionHistorial) => void;
}

const ch = createColumnHelper<SimulacionHistorial>();

export function SimulationHistoryTab({
  simulaciones,
  isLoading,
  isError,
  selectedScenarioIds,
  onRetry,
  onAddToComparison,
}: SimulationHistoryTabProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'fecha', desc: true }]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<SimulacionHistorial, any>[]>(
    () => [
      ch.accessor('fecha', {
        header: 'Fecha',
        cell: (info) => (
          <span className="whitespace-nowrap text-xs text-ink-secondary">
            {formatDateTime(info.getValue())}
          </span>
        ),
      }),
      ch.accessor('parcelaNombre', {
        header: 'Parcela',
        cell: (info) => <span className="text-sm font-semibold text-ink-primary">{info.getValue()}</span>,
      }),
      ch.accessor('escenarioNombre', {
        header: 'Escenario',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div>
              <p className="text-sm font-semibold leading-tight text-ink-primary">
                {info.getValue()}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-secondary">
                {formatNumber(row.precipitacion_mm, 1)} mm · {formatNumber(row.duracion_h, 1)} h ·{' '}
                {formatNumber(row.intensidad_mmh, 1)} mm/h
              </p>
            </div>
          );
        },
      }),
      ch.accessor('metodo', {
        header: 'Método',
        cell: (info) => (
          <Badge variant="neutral" className="font-mono text-[11px]">
            {info.getValue()}
          </Badge>
        ),
      }),
      ch.accessor('laminaEscurrida_mm', {
        header: 'Escurrimiento Q',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="text-right tabular-nums">
              <p className="text-sm font-bold text-hydro">{formatNumber(info.getValue(), 2)} mm</p>
              <p className="text-[11px] text-ink-secondary">
                {formatNumber(row.volumenEscurrido_m3, 1)} m³
              </p>
            </div>
          );
        },
      }),
      ch.accessor('usuario', {
        header: 'Usuario',
        cell: (info) => <span className="text-xs text-ink-secondary">{info.getValue()}</span>,
      }),
      ch.display({
        id: 'origen',
        header: 'Procedencia',
        cell: () => <ProvenanceBadge provenance="estimated" isDemo={ENV_CONFIG.useMocks} />,
      }),
      ch.display({
        id: 'accion',
        header: 'Acción',
        cell: (info) => {
          const sim = info.row.original;
          const alreadyAdded = selectedScenarioIds.includes(sim.escenarioId);
          return (
            <div className="text-right">
              <Button
                size="sm"
                variant={alreadyAdded ? 'ghost' : 'outline'}
                disabled={alreadyAdded}
                onClick={() => onAddToComparison(sim)}
                className="whitespace-nowrap text-xs"
              >
                {alreadyAdded ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    En comparación
                  </>
                ) : (
                  <>
                    <PlusCircle className="h-3.5 w-3.5 text-hydro" />
                    Agregar a comparación
                  </>
                )}
              </Button>
            </div>
          );
        },
      }),
    ],
    [selectedScenarioIds, onAddToComparison],
  );

  const table = useReactTable({
    data: simulaciones,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="h-4 w-4 text-hydro" />
              Historial de simulaciones (RF-09.8)
            </CardTitle>
            <CardDescription className="mt-0.5">
              Simulaciones hidrológicas previas disponibles para integrar a la comparativa activa.
            </CardDescription>
          </div>
          <ProvenanceBadge provenance="estimated" isDemo={ENV_CONFIG.useMocks} />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4">
            <LoadingSkeleton rows={6} />
          </div>
        ) : isError ? (
          <div className="p-4">
            <ErrorState
              title="Error al cargar el historial de simulaciones"
              description="Intenta recargar la consulta."
              onRetry={onRetry}
            />
          </div>
        ) : simulaciones.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Sin simulaciones registradas"
              description="Ejecuta una simulación de escurrimiento para consultarla aquí."
            />
          </div>
        ) : (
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
                              className="inline-flex items-center gap-1 text-xs font-bold text-ink-secondary transition-colors hover:text-ink-primary"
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
                            <span className="text-xs font-bold">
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
  );
}

import { useState, useMemo } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  type SortingState,
  type Row,
} from '@tanstack/react-table';
import { ArrowUpDown, ArrowUp, ArrowDown, Search, X } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Input } from '@/shared/components/FormControls';
import { EmptyState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { cn } from '@/shared/utils/cn';
import { formatDate, formatNumber } from '@/shared/utils/formatters';
import type { Estacion } from '../types';

const ch = createColumnHelper<Estacion>();

const columns = [
  ch.accessor('nombre', {
    header: 'Nombre',
    cell: (info) => (
      <span
        className="block max-w-[160px] truncate text-sm font-semibold text-ink-primary"
        title={info.getValue()}
      >
        {info.getValue()}
      </span>
    ),
  }),
  ch.accessor('clave', {
    header: 'Código',
    cell: (info) => (
      <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs text-ink-primary">
        {info.getValue()}
      </code>
    ),
  }),
  ch.accessor('coordenadas', {
    id: 'lat',
    header: 'Latitud',
    cell: (info) => (
      <span className="text-xs tabular-nums text-ink-primary">
        {formatNumber(info.getValue().lat, 4)}°
      </span>
    ),
    sortingFn: (a, b) => a.original.coordenadas.lat - b.original.coordenadas.lat,
  }),
  ch.accessor('coordenadas', {
    id: 'lng',
    header: 'Longitud',
    cell: (info) => (
      <span className="text-xs tabular-nums text-ink-primary">
        {formatNumber(info.getValue().lng, 4)}°
      </span>
    ),
    sortingFn: (a, b) => a.original.coordenadas.lng - b.original.coordenadas.lng,
  }),
  ch.accessor('altitud_m', {
    header: 'Elevación',
    cell: (info) => (
      <span className="block text-right text-xs tabular-nums text-ink-primary">
        {info.getValue().toLocaleString('es-MX')} m
      </span>
    ),
  }),
  ch.accessor('activa', {
    header: 'Estado',
    cell: (info) => (
      <Badge variant={info.getValue() ? 'success' : 'neutral'} className="px-1.5 py-0 text-[10px]">
        {info.getValue() ? 'Activa' : 'Inactiva'}
      </Badge>
    ),
    sortingFn: (a, b) => Number(b.original.activa) - Number(a.original.activa),
  }),
  ch.accessor('ultimaLectura', {
    header: 'Última lectura',
    cell: (info) => {
      const v = info.getValue();
      return <span className="text-xs text-ink-secondary">{v ? formatDate(v) : '—'}</span>;
    },
  }),
];

function SortableHeader({
  label,
  sorted,
  onClick,
}: {
  label: string;
  sorted: false | 'asc' | 'desc';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex select-none items-center gap-1 text-xs font-bold text-ink-secondary transition-colors hover:text-ink-primary"
    >
      {label}
      {sorted === false ? (
        <ArrowUpDown className="h-3 w-3 opacity-50" />
      ) : sorted === 'asc' ? (
        <ArrowUp className="h-3 w-3 text-hydro" />
      ) : (
        <ArrowDown className="h-3 w-3 text-hydro" />
      )}
    </button>
  );
}

interface StationTableProps {
  stations: Estacion[];
  isLoading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function StationTable({
  stations,
  isLoading,
  selectedId,
  onSelect,
}: StationTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const data = useMemo(() => stations, [stations]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: (row: Row<Estacion>, _colId: string, value: string) => {
      const q = value.toLowerCase();
      return (
        row.original.nombre.toLowerCase().includes(q) ||
        row.original.clave.toLowerCase().includes(q) ||
        row.original.municipio.toLowerCase().includes(q) ||
        row.original.operador.toLowerCase().includes(q)
      );
    },
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-secondary" />
        <Input
          placeholder="Buscar por nombre, código, municipio…"
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          className="min-h-[34px] py-1 pl-8 pr-8 text-xs"
        />
        {globalFilter && (
          <button
            type="button"
            onClick={() => setGlobalFilter('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary"
            aria-label="Limpiar búsqueda"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!isLoading && (
        <p className="px-0.5 text-xs text-ink-secondary">
          {table.getRowModel().rows.length} de {stations.length} estaciones
          {globalFilter && ` · filtro: "${globalFilter}"`}
        </p>
      )}

      <div className="overflow-hidden rounded-md border border-border-subtle">
        {isLoading ? (
          <LoadingSkeleton rows={5} />
        ) : !table.getRowModel().rows.length ? (
          <EmptyState
            title="Sin resultados"
            description="Prueba con otro término de búsqueda o limpia el filtro."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-border-light bg-surface-subtle">
                    {hg.headers.map((header) => (
                      <th key={header.id} className="whitespace-nowrap px-3 py-2.5 text-left">
                        {header.isPlaceholder ? null : (
                          <SortableHeader
                            label={String(header.column.columnDef.header)}
                            sorted={header.column.getIsSorted()}
                            onClick={header.column.getToggleSortingHandler() as () => void}
                          />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-border-light">
                {table.getRowModel().rows.map((row) => {
                  const sel = row.original.id === selectedId;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => onSelect(row.original.id)}
                      className={cn(
                        'cursor-pointer transition-colors',
                        sel ? 'bg-hydro-tint hover:bg-hydro-tint' : 'hover:bg-surface-subtle/60',
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-3 py-2 align-middle">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

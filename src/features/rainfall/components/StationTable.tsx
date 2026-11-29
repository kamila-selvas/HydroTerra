import { useState, useMemo } from 'react'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  type SortingState,
  type Row,
} from '@tanstack/react-table'
import { ArrowUpDown, ArrowUp, ArrowDown, Search, X } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { formatDate, formatNumber, cn } from '@/shared/lib/utils'
import type { Estacion } from '../types'

// ─── Column helper ────────────────────────────────────────────────────────────

const ch = createColumnHelper<Estacion>()

const columns = [
  ch.accessor('nombre', {
    header: 'Nombre',
    cell: (info) => (
      <span className="font-medium text-sm leading-tight block max-w-[160px] truncate" title={info.getValue()}>
        {info.getValue()}
      </span>
    ),
  }),
  ch.accessor('clave', {
    header: 'Código',
    cell: (info) => (
      <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{info.getValue()}</code>
    ),
  }),
  ch.accessor('coordenadas', {
    id: 'lat',
    header: 'Latitud',
    cell: (info) => <span className="text-xs tabular-nums">{formatNumber(info.getValue().lat, 4)}°</span>,
    sortingFn: (a, b) => a.original.coordenadas.lat - b.original.coordenadas.lat,
  }),
  ch.accessor('coordenadas', {
    id: 'lng',
    header: 'Longitud',
    cell: (info) => <span className="text-xs tabular-nums">{formatNumber(info.getValue().lng, 4)}°</span>,
    sortingFn: (a, b) => a.original.coordenadas.lng - b.original.coordenadas.lng,
  }),
  ch.accessor('altitud_m', {
    header: 'Altitud (m)',
    cell: (info) => (
      <span className="text-xs tabular-nums text-right block">{info.getValue().toLocaleString('es-MX')} m</span>
    ),
  }),
  ch.accessor('activa', {
    header: 'Estado',
    cell: (info) => (
      <Badge variant={info.getValue() ? 'medido' : 'outline'} className="text-[10px] px-1.5 py-0">
        {info.getValue() ? 'Activa' : 'Inactiva'}
      </Badge>
    ),
    sortingFn: (a, b) => Number(b.original.activa) - Number(a.original.activa),
  }),
  ch.accessor('ultimaLectura', {
    header: 'Última lectura',
    cell: (info) => {
      const v = info.getValue()
      return (
        <span className="text-xs text-muted-foreground">
          {v ? formatDate(v) : '—'}
        </span>
      )
    },
  }),
]

// ─── Cabecera de columna con sort ─────────────────────────────────────────────

function SortableHeader({
  label,
  sorted,
  onClick,
}: {
  label: string
  sorted: false | 'asc' | 'desc'
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors select-none"
    >
      {label}
      {sorted === false ? (
        <ArrowUpDown className="h-3 w-3 opacity-50" />
      ) : sorted === 'asc' ? (
        <ArrowUp className="h-3 w-3 text-primary" />
      ) : (
        <ArrowDown className="h-3 w-3 text-primary" />
      )}
    </button>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

interface StationTableProps {
  stations: Estacion[]
  isLoading: boolean
  selectedId: string | null
  onSelect: (id: string) => void
}

export function StationTable({
  stations,
  isLoading,
  selectedId,
  onSelect,
}: StationTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')

  const data = useMemo(() => stations, [stations])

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
      const q = value.toLowerCase()
      return (
        row.original.nombre.toLowerCase().includes(q) ||
        row.original.clave.toLowerCase().includes(q) ||
        row.original.municipio.toLowerCase().includes(q) ||
        row.original.operador.toLowerCase().includes(q)
      )
    },
  })

  return (
    <div className="flex flex-col gap-2">
      {/* Buscador */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Buscar por nombre, código, municipio…"
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          className="pl-8 pr-8 h-8 text-xs"
        />
        {globalFilter && (
          <button
            onClick={() => setGlobalFilter('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Contador */}
      {!isLoading && (
        <p className="text-xs text-muted-foreground px-0.5">
          {table.getRowModel().rows.length} de {stations.length} estaciones
          {globalFilter && ` · filtro: "${globalFilter}"`}
        </p>
      )}

      {/* Tabla */}
      <div className="rounded-md border overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : !table.getRowModel().rows.length ? (
          <EmptyState
            title="Sin resultados"
            description='Prueba otra búsqueda o limpia el filtro.'
            className="py-10"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b bg-muted/40">
                    {hg.headers.map((header) => (
                      <th key={header.id} className="px-3 py-2.5 text-left whitespace-nowrap">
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
              <tbody className="divide-y">
                {table.getRowModel().rows.map((row) => {
                  const sel = row.original.id === selectedId
                  return (
                    <tr
                      key={row.id}
                      onClick={() => onSelect(row.original.id)}
                      className={cn(
                        'cursor-pointer transition-colors',
                        sel
                          ? 'bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100'
                          : 'hover:bg-muted/40',
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-3 py-2 align-middle">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

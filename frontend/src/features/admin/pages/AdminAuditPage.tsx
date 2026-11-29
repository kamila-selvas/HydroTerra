import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Badge, ProvenanceBadge } from '@/shared/components/Badge';
import { Input, Select } from '@/shared/components/FormControls';
import { DemoModeBanner, EmptyState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { adminService } from '@/features/admin/services/adminService';

export function AdminAuditPage() {
  const { data: audits = [], isLoading } = useQuery({
    queryKey: ['admin-audit-simulations'],
    queryFn: () => adminService.listSimulationAudits(),
  });

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return audits.filter((a) => {
      const okText =
        !q ||
        a.id.toLowerCase().includes(q) ||
        a.parcelName.toLowerCase().includes(q) ||
        a.analystName.toLowerCase().includes(q);
      const okMethod =
        methodFilter === 'all' || a.method.toLowerCase().includes(methodFilter.toLowerCase());
      return okText && okMethod;
    });
  }, [audits, search, methodFilter]);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-ink-primary">
              Auditoría de simulaciones hidrológicas
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Registro histórico de solo lectura. No se permite eliminar entradas de auditoría desde
              la interfaz.
            </p>
          </div>
          <Badge variant="neutral">Solo lectura · Inmutable</Badge>
        </div>

        <DemoModeBanner message="Los resultados listados son ejemplos ilustrativos; los motores hidrológicos serán ejecutados en el backend." />

        <div className="overflow-hidden rounded-md border border-border-subtle bg-surface-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-light p-4">
            <div className="relative min-w-[220px] max-w-sm flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por ID, parcela o analista..."
                aria-label="Buscar simulaciones en auditoría"
                className="min-h-[36px] pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="audit-method-filter" className="text-sm font-semibold text-ink-secondary">
                Método:
              </label>
              <Select
                id="audit-method-filter"
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="min-h-[36px] w-auto py-1"
              >
                <option value="all">Todos</option>
                <option value="SCS-CN">SCS-CN</option>
                <option value="Racional">Método Racional</option>
              </Select>
            </div>
          </div>

          {isLoading ? (
            <div className="p-4">
              <LoadingSkeleton rows={4} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Sin registros de auditoría"
                description="No hay simulaciones que coincidan con el filtro aplicado."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-bg text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 font-bold">ID y fecha</th>
                    <th className="px-4 py-3 font-bold">Parcela</th>
                    <th className="px-4 py-3 font-bold">Analista</th>
                    <th className="px-4 py-3 font-bold">Método</th>
                    <th className="px-4 py-3 font-bold">Precipitación (mm)</th>
                    <th className="px-4 py-3 font-bold">Volumen escurrido (m³)</th>
                    <th className="px-4 py-3 font-bold">Caudal pico (m³/s)</th>
                    <th className="px-4 py-3 font-bold">Procedencia</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id} className="border-b border-border-light hover:bg-surface-bg/70">
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="font-mono text-[13px] font-bold">{s.id}</div>
                        <div className="text-xs text-ink-secondary">{s.executedAt}</div>
                      </td>
                      <td className="px-4 py-3 font-semibold">{s.parcelName}</td>
                      <td className="px-4 py-3">{s.analystName}</td>
                      <td className="px-4 py-3">{s.method}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono">
                        {s.rainfallMm.toFixed(1)} mm
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-hydro">
                        {s.runoffVolumeM3 !== null
                          ? `${s.runoffVolumeM3.toLocaleString('es-MX')} m³`
                          : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-brand-forest">
                        {s.peakDischargeM3s !== null ? `${s.peakDischargeM3s.toFixed(2)} m³/s` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <ProvenanceBadge provenance={s.provenance} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

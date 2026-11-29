import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { FormField, Input, Select } from '@/shared/components/FormControls';
import { ConfirmDialog, Modal } from '@/shared/components/Modal';
import { DemoModeBanner, EmptyState } from '@/shared/components/StateFeedback';
import { adminService } from '@/features/admin/services/adminService';
import {
  useDeleteParcelMutation,
  useParcelsQuery,
  useReassignProducerMutation,
} from '@/features/parcels/hooks/useParcels';
import { useUiStore } from '@/shared/stores/useUiStore';
import type { Parcel } from '@/shared/types/domain.types';

export function AdminParcelsPage() {
  const navigate = useNavigate();
  const { data: parcels = [] } = useParcelsQuery();
  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminService.listUsers(),
  });
  const deleteMutation = useDeleteParcelMutation();
  const reassignMutation = useReassignProducerMutation();
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const addToast = useUiStore((s) => s.addToast);

  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Parcel | null>(null);
  const [reassignTarget, setReassignTarget] = useState<Parcel | null>(null);
  const [selectedProducerId, setSelectedProducerId] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parcels;
    return parcels.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.municipality.toLowerCase().includes(q) ||
        p.producerName.toLowerCase().includes(q),
    );
  }, [parcels, search]);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1320px] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-ink-primary">
              Administración global de parcelas
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Supervisión centralizada de las parcelas agrícolas registradas en el sistema.
            </p>
          </div>
          <Link to="/parcels/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" aria-hidden="true" /> Nueva parcela
            </Button>
          </Link>
        </div>

        <DemoModeBanner />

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
                placeholder="Buscar parcela, municipio o productor..."
                aria-label="Buscar parcelas en catastro global"
                className="min-h-[36px] pl-9"
              />
            </div>
            <span className="text-[13px] text-ink-secondary">
              {filtered.length} parcelas registradas
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Sin parcelas encontradas"
                description="No hay parcelas que coincidan con el criterio de búsqueda."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-bg text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 font-bold">Parcela</th>
                    <th className="px-4 py-3 font-bold">Municipio</th>
                    <th className="px-4 py-3 font-bold">Superficie aprox.</th>
                    <th className="px-4 py-3 font-bold">Productor</th>
                    <th className="px-4 py-3 font-bold">Procedencia</th>
                    <th className="px-4 py-3 font-bold">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b border-border-light hover:bg-surface-bg/70">
                      <td className="px-4 py-3">
                        <div className="font-bold text-ink-primary">{p.name}</div>
                        <div className="font-mono text-xs text-ink-secondary">{p.referenceCode}</div>
                      </td>
                      <td className="px-4 py-3">{p.municipality}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono">{p.areaHa} ha</td>
                      <td className="px-4 py-3">{p.producerName}</td>
                      <td className="px-4 py-3">
                        <ProvenanceBadge provenance={p.provenance} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setActiveParcelId(p.id);
                              navigate('/parcels');
                            }}
                          >
                            Ver en mapa
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/parcels/${p.id}/edit`)}
                          >
                            Editar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setReassignTarget(p);
                              setSelectedProducerId(p.producerId);
                            }}
                          >
                            Reasignar
                          </Button>
                          <Button
                            variant="danger-outline"
                            size="sm"
                            onClick={() => setDeleteTarget(p)}
                          >
                            Eliminar
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(reassignTarget)}
        onOpenChange={(open) => {
          if (!open) setReassignTarget(null);
        }}
        title="Reasignar productor de parcela"
        description={reassignTarget?.name}
        footer={
          <>
            <Button variant="outline" onClick={() => setReassignTarget(null)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              disabled={!selectedProducerId || reassignMutation.isPending}
              onClick={async () => {
                if (!reassignTarget) return;
                await reassignMutation.mutateAsync({
                  parcelId: reassignTarget.id,
                  producerId: selectedProducerId,
                });
                setReassignTarget(null);
                addToast('Productor reasignado en el adaptador local.', 'success');
              }}
            >
              Guardar asignación
            </Button>
          </>
        }
      >
        <FormField label="Nuevo productor o responsable" htmlFor="reassign-producer-select">
          <Select
            id="reassign-producer-select"
            value={selectedProducerId}
            onChange={(e) => setSelectedProducerId(e.target.value)}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} ({u.email})
              </option>
            ))}
          </Select>
        </FormField>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Eliminar parcela"
        message={
          deleteTarget
            ? `¿Confirmas eliminar "${deleteTarget.name}" del adaptador local? En producción se validarán dependencias en PostGIS.`
            : ''
        }
        confirmLabel="Eliminar parcela"
        onConfirm={() => {
          if (!deleteTarget) return;
          void deleteMutation.mutateAsync(deleteTarget.id).then(() => {
            addToast('Parcela eliminada del adaptador local.', 'error');
          });
        }}
      />
    </div>
  );
}

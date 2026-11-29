import { useNavigate } from 'react-router-dom';
import { Edit3, Sprout } from 'lucide-react';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import type { Parcel } from '@/shared/types/domain.types';

export function ParcelDetailPanel({
  parcel,
  canEdit,
  onOpenAgronomy,
}: {
  parcel: Parcel;
  canEdit: boolean;
  onOpenAgronomy: () => void;
}) {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-ink-secondary">
          {parcel.referenceCode}
        </span>
        <ProvenanceBadge provenance={parcel.provenance} />
      </div>

      <p className="text-[12.5px] text-ink-secondary">{parcel.provenanceNote}</p>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-md border border-border-subtle bg-surface-bg p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
            Superficie aprox.
          </div>
          <div className="mt-1 font-mono text-xl font-extrabold text-ink-primary">
            {parcel.areaHa} ha
          </div>
          <div className="text-xs text-ink-secondary">
            {parcel.areaM2.toLocaleString('es-MX')} m² (preliminar)
          </div>
        </div>

        <div className="rounded-md border border-border-subtle bg-surface-bg p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
            Elevación ref.
          </div>
          <div className="mt-1 font-mono text-xl font-extrabold text-ink-primary">
            {parcel.elevationMsl} m
          </div>
          <div className="text-xs text-ink-secondary">m.s.n.m.</div>
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
          Ubicación
        </div>
        <div className="rounded border border-border-light bg-surface-bg px-3 py-2 text-sm text-ink-primary">
          {parcel.region}
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
          Productor asignado
        </div>
        <div className="rounded border border-border-light bg-surface-bg px-3 py-2 text-sm text-ink-primary">
          {parcel.producerName}
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
          Descripción
        </div>
        <p className="text-sm leading-relaxed text-ink-secondary">{parcel.description}</p>
      </div>

      <div className="rounded-md border border-border-subtle bg-surface-bg p-3 text-[13px]">
        <div className="font-bold text-ink-primary">Estado de simulación hidrológica</div>
        {parcel.hasSimulation ? (
          <p className="mt-1 text-hydro">
            Asociada a corrida ilustrativa <code className="font-mono">{parcel.lastSimulationId}</code>.
          </p>
        ) : (
          <p className="mt-1 text-ink-secondary">
            Sin simulación asociada. No se muestran resultados hidrológicos ni niveles de riesgo.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2.5 pt-2">
        {canEdit && (
          <Button variant="outline" onClick={() => navigate(`/parcels/${parcel.id}/edit`)}>
            <Edit3 className="h-4 w-4" aria-hidden="true" /> Editar parcela
          </Button>
        )}
        <Button variant="hydro" onClick={onOpenAgronomy}>
          <Sprout className="h-4 w-4" aria-hidden="true" /> Suelos y cultivos
        </Button>
      </div>
    </div>
  );
}

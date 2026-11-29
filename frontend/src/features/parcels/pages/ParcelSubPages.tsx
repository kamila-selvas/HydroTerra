import { DemoModeBanner, EmptyState } from '@/shared/components/StateFeedback';
import { AgronomyFormPanel } from '@/features/parcels/components/AgronomyFormPanel';
import { ParcelHistoryPanel } from '@/features/parcels/components/ParcelHistoryPanel';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { useUiStore } from '@/shared/stores/useUiStore';

export function ParcelAgronomyPage() {
  const user = useAuthStore((s) => s.user);
  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const { data: parcels = [] } = useParcelsQuery();
  const parcel = parcels.find((p) => p.id === activeParcelId) ?? parcels[0] ?? null;
  const canEdit = user?.role === 'admin' || user?.role === 'agricultural_technician';

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[820px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold text-ink-primary">Suelos y cultivos</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Características físicas y agrícolas de la parcela activa:{' '}
            <strong className="text-ink-primary">{parcel?.name ?? 'Sin parcela'}</strong>.
          </p>
        </div>

        <DemoModeBanner />

        {parcel ? (
          <AgronomyFormPanel parcel={parcel} canEdit={canEdit} />
        ) : (
          <EmptyState
            title="Sin parcela seleccionada"
            description="Selecciona una parcela disponible para consultar o editar sus características agrícolas."
          />
        )}
      </div>
    </div>
  );
}

export function ParcelHistoryPage() {
  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const { data: parcels = [] } = useParcelsQuery();
  const parcel = parcels.find((p) => p.id === activeParcelId) ?? parcels[0] ?? null;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[860px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold text-ink-primary">Historial de modificaciones</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Registro cronológico de cambios en{' '}
            <strong className="text-ink-primary">{parcel?.name ?? 'Sin parcela'}</strong>.
          </p>
        </div>

        <DemoModeBanner />

        {parcel ? (
          <ParcelHistoryPanel parcelId={parcel.id} />
        ) : (
          <EmptyState
            title="Sin parcela seleccionada"
            description="Selecciona una parcela para revisar su historial de modificaciones."
          />
        )}
      </div>
    </div>
  );
}

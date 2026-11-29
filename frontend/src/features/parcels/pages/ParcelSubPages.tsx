import { Select } from '@/shared/components/FormControls';
import { DemoModeBanner, EmptyState } from '@/shared/components/StateFeedback';
import { AgronomyFormPanel } from '@/features/parcels/components/AgronomyFormPanel';
import { ParcelHistoryPanel } from '@/features/parcels/components/ParcelHistoryPanel';
import { useParcelsQuery } from '@/features/parcels/hooks/useParcels';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { useUiStore } from '@/shared/stores/useUiStore';

export function ParcelAgronomyPage() {
  const user = useAuthStore((s) => s.user);
  const activeParcelId = useUiStore((s) => s.activeParcelId);
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const { data: parcels = [] } = useParcelsQuery();
  const parcel = parcels.find((p) => p.id === activeParcelId) ?? parcels[0] ?? null;
  const canEdit = user?.role === 'admin' || user?.role === 'agricultural_technician';

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[820px] space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-ink-primary">Suelos y cultivos</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Características físicas y agrícolas de la parcela seleccionada.
            </p>
          </div>
          {parcels.length > 0 && (
            <div className="w-full sm:w-[300px]">
              <label
                htmlFor="agronomy-parcel-select"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-secondary"
              >
                Parcela seleccionada
              </label>
              <Select
                id="agronomy-parcel-select"
                value={parcel?.id ?? ''}
                onChange={(e) => setActiveParcelId(e.target.value)}
              >
                {parcels.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.areaHa} ha)
                  </option>
                ))}
              </Select>
            </div>
          )}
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
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const { data: parcels = [] } = useParcelsQuery();
  const parcel = parcels.find((p) => p.id === activeParcelId) ?? parcels[0] ?? null;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[860px] space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-light pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-ink-primary">Historial de modificaciones</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Registro cronológico inmutable de cambios en la parcela seleccionada.
            </p>
          </div>
          {parcels.length > 0 && (
            <div className="w-full sm:w-[300px]">
              <label
                htmlFor="history-parcel-select"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-secondary"
              >
                Parcela seleccionada
              </label>
              <Select
                id="history-parcel-select"
                value={parcel?.id ?? ''}
                onChange={(e) => setActiveParcelId(e.target.value)}
              >
                {parcels.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.areaHa} ha)
                  </option>
                ))}
              </Select>
            </div>
          )}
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

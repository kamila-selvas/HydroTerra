import { ArrowRight } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { EmptyState, LoadingSkeleton } from '@/shared/components/StateFeedback';
import { useParcelHistoryQuery } from '@/features/parcels/hooks/useParcels';

export function ParcelHistoryPanel({ parcelId }: { parcelId: string }) {
  const { data: entries = [], isLoading } = useParcelHistoryQuery(parcelId);

  if (isLoading) return <LoadingSkeleton rows={3} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-ink-primary">Historial de modificaciones</h3>
          <p className="text-xs text-ink-secondary">
            Solo lectura desde la interfaz (sin opciones de eliminación).
          </p>
        </div>
        <Badge variant="neutral">{entries.length} eventos</Badge>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title="Sin modificaciones registradas"
          description="Cuando se editen los datos o geometrías de esta parcela aparecerán aquí."
        />
      ) : (
        <ol className="relative space-y-3.5 border-l-2 border-border-subtle pl-4">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="relative rounded-md border border-border-subtle bg-surface-card p-3.5"
            >
              <span
                className="absolute -left-[22px] top-4 h-2.5 w-2.5 rounded-full border-2 border-surface-card bg-brand-secondary"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-start justify-between gap-2">
                <strong className="text-[13.5px] text-ink-primary">{entry.action}</strong>
                <time className="text-xs text-ink-secondary">
                  {new Date(entry.timestamp).toLocaleDateString('es-MX')}
                </time>
              </div>
              <div className="mt-0.5 text-xs text-ink-secondary">
                Responsable: <strong className="text-ink-primary">{entry.authorName}</strong> (
                {entry.authorRoleLabel})
              </div>
              <p className="mt-1.5 text-[13px] text-ink-primary">{entry.summary}</p>
              <div className="mt-2 space-y-1.5">
                {entry.changes.map((c, idx) => (
                  <div
                    key={`${entry.id}-${idx}`}
                    className="flex flex-wrap items-center gap-1.5 rounded bg-surface-bg px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-ink-primary">{c.field}:</span>
                    <span className="rounded bg-status-error-bg px-1.5 py-0.5 text-status-error line-through">
                      {c.previousValue}
                    </span>
                    <ArrowRight className="h-3 w-3 text-ink-secondary" aria-hidden="true" />
                    <span className="rounded bg-status-success-bg px-1.5 py-0.5 font-bold text-status-success">
                      {c.newValue}
                    </span>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

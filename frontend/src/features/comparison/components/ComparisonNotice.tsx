import { Info } from 'lucide-react';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { ENV_CONFIG } from '@/shared/services/apiClient';

export function ComparisonNotice() {
  return (
    <div
      role="note"
      className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-[#D97706] bg-status-warning-bg px-4 py-3 text-xs text-status-warning sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed">
          Los resultados son estimaciones; su precisión depende del DEM, la lluvia, el suelo y la
          cobertura.
        </p>
      </div>
      <ProvenanceBadge provenance="estimated" isDemo={ENV_CONFIG.useMocks} className="shrink-0" />
    </div>
  );
}

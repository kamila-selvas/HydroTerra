export interface LegendItem {
  label: string;
  range: string;
  color: string;
  pattern?: 'solid' | 'diagonal' | 'cross';
}

/**
 * Componente compartido de leyenda científica multimodal (reutilizable por Dev 2 y Dev 3).
 * Comunica información mediante color, trama geométrica y etiquetas numéricas explícitas.
 */
export function ScientificLegend({
  title,
  unit,
  items,
}: {
  title: string;
  unit?: string;
  items: LegendItem[];
}) {
  return (
    <div
      className="rounded-md border border-border-subtle bg-surface-card p-3.5 text-xs shadow-sm"
      role="region"
      aria-label={`Leyenda: ${title}`}
    >
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="font-bold uppercase tracking-wide text-ink-primary">{title}</span>
        {unit && <span className="font-mono text-[11px] text-ink-secondary">{unit}</span>}
      </div>
      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-ink-primary">
              <span
                className="inline-block h-3.5 w-5 shrink-0 rounded-sm border border-ink-primary/40"
                style={{
                  backgroundColor: item.color,
                  backgroundImage:
                    item.pattern === 'diagonal'
                      ? 'repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(30,41,59,0.5) 3px, rgba(30,41,59,0.5) 5px)'
                      : item.pattern === 'cross'
                        ? 'repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(30,41,59,0.55) 3px, rgba(30,41,59,0.55) 4px), repeating-linear-gradient(-45deg, transparent, transparent 3px, rgba(30,41,59,0.55) 3px, rgba(30,41,59,0.55) 4px)'
                        : undefined,
                }}
                aria-hidden="true"
              />
              <span className="font-medium">{item.label}</span>
            </span>
            <span className="font-mono text-[11.5px] text-ink-secondary">{item.range}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Button } from '@/shared/components/Button';
import { ScientificLegend } from '@/shared/components/ScientificLegend';

/**
 * Contenedor de integración reservado para módulos asignados a otros integrantes del equipo.
 * No implementa lógica de negocio ni motores hidrológicos; únicamente respeta la ruta y muestra el punto de acoplamiento.
 */
export function ReservedModuleView({
  title,
  summary,
  showLegendSample = false,
}: {
  title: string;
  summary: string;
  showLegendSample?: boolean;
}) {
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[920px] space-y-5">
        <div className="border-b border-border-light pb-4">
          <h1 className="text-2xl font-extrabold text-ink-primary">{title}</h1>
          <p className="mt-1 text-sm text-ink-secondary">{summary}</p>
        </div>

        <div className="rounded-md border border-border-subtle bg-surface-card p-6 space-y-4">
          <p className="text-sm leading-relaxed text-ink-primary">
            Este módulo se encuentra en integración dentro de la arquitectura modular compartida de
            HydroTerra. Los componentes de interfaz, el contexto de parcela activa y el sistema de
            diseño están listos para su acoplamiento.
          </p>
          {showLegendSample && (
            <div className="max-w-sm">
              <ScientificLegend
                title="Ejemplo de leyenda compartida"
                unit="Nivel"
                items={[
                  { label: 'Susceptibilidad baja', range: 'Nivel 1', color: '#F0FDF4', pattern: 'solid' },
                  { label: 'Susceptibilidad alta', range: 'Nivel 2', color: '#FFFBEB', pattern: 'diagonal' },
                  { label: 'Concentración severa', range: 'Nivel 3', color: '#FEF2F2', pattern: 'cross' },
                ]}
              />
            </div>
          )}
          <div className="pt-2">
            <Link to="/parcels">
              <Button variant="outline">Volver al explorador cartográfico 2D</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

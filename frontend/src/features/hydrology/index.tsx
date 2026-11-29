import { ReservedModuleView } from '@/shared/components/ReservedModuleView';

export function SimulationsPage() {
  return (
    <ReservedModuleView
      title="Laboratorio de simulación hidrológica"
      summary="Configuración y ejecución de escenarios de escurrimiento superficial mediante el backend científico."
    />
  );
}

export function RunoffMapsPage() {
  return (
    <ReservedModuleView
      title="Mapas de escurrimiento y susceptibilidad"
      summary="Visualización de rutas de flujo, acumulación de agua y zonas susceptibles a inundación y erosión."
      showLegendSample
    />
  );
}

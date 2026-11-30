import { ReservedModuleView } from '@/shared/components/ReservedModuleView';

export { SimulationPage } from './pages/SimulationPage';
export { SimulationPage as SimulationsPage } from './pages/SimulationPage';

export function RunoffMapsPage() {
  return (
    <ReservedModuleView
      title="Mapas de escurrimiento y susceptibilidad"
      summary="Visualización de rutas de flujo, acumulación de agua y zonas susceptibles a inundación y erosión."
      showLegendSample
    />
  );
}

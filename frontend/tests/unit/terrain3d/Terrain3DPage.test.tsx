import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { useAuthStore } from '@/shared/stores/useAuthStore';
import { useUiStore } from '@/shared/stores/useUiStore';
import { mockDb } from '@/shared/services/mockDatabase';
import { Terrain3DPage } from '@/features/terrain3d/pages/Terrain3DPage';
import {
  INITIAL_TERRAIN_LAYERS,
  useTerrainViewportStore,
} from '@/features/terrain3d/hooks/useTerrainViewportStore';
import type { HydrologyOverlayContract } from '@/features/terrain3d';

// Mock liviano de Canvas WebGL en JSDOM (el render WebGL real se audita en Playwright)
vi.mock('@/features/terrain3d/components/TerrainViewport3D', () => ({
  TerrainViewport3D: ({
    parcel,
    layers,
    verticalExaggeration,
    onFallbackTo2D,
  }: {
    parcel: { name: string };
    layers: { surfaceMode: string };
    verticalExaggeration: number;
    onFallbackTo2D: () => void;
  }) => {
    if (window.__HYDROTERRA_FORCE_NO_WEBGL__) {
      return (
        <div data-testid="terrain-webgl-fallback" role="alert">
          <p>Visor tridimensional WebGL no disponible</p>
          <button type="button" onClick={onFallbackTo2D}>
            Cambiar a Mapa 2D
          </button>
        </div>
      );
    }
    return (
      <div
        data-testid="terrain-3d-canvas-container"
        data-surface={layers.surfaceMode}
        data-exaggeration={verticalExaggeration}
      >
        Mock 3D Viewport: {parcel.name}
      </div>
    );
  },
}));

vi.mock('@/features/terrain3d/components/TerrainMap2D', () => ({
  TerrainMap2D: ({
    parcel,
    layers,
  }: {
    parcel: { name: string };
    layers: { surfaceMode: string };
  }) => (
    <div data-testid="terrain-2d-map-container" data-surface={layers.surfaceMode}>
      Mock 2D Map: {parcel.name}
    </div>
  ),
}));

function renderTerrainPage(hydrologyContract?: HydrologyOverlayContract) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Terrain3DPage hydrologyContract={hydrologyContract} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Terrain3DPage — Integración RF-02, RF-05, RBAC y contratos', () => {
  beforeEach(() => {
    window.__HYDROTERRA_FORCE_NO_WEBGL__ = false;
    useAuthStore.getState().setSession(mockDb.users[0]); // admin
    useUiStore.setState({ activeParcelId: 'parc-001', mapBaseLayer: 'satellite', toasts: [] });
    useTerrainViewportStore.setState({
      viewMode: '3d',
      verticalExaggeration: 2.0,
      cameraPreset: 'isometric',
      cameraSignal: null,
      layers: structuredClone(INITIAL_TERRAIN_LAYERS),
      inspectedPoint: null,
      selectedRouteId: null,
      lastValidatedDemFile: null,
      mobilePanelOpen: false,
    });
  });

  it('permite carga DEM solo a Administrador y Analista hidrológico (oculta para Productor y Consulta)', async () => {
    const { unmount } = renderTerrainPage();
    await waitFor(() => {
      expect(screen.getByTestId('open-dem-upload-btn')).toBeInTheDocument();
    });
    unmount();

    // Analista hidrológico sí puede cargar DEM
    useAuthStore.getState().setSession(mockDb.users[2]);
    const r2 = renderTerrainPage();
    await waitFor(() => {
      expect(screen.getByTestId('open-dem-upload-btn')).toBeInTheDocument();
    });
    r2.unmount();

    // Productor agrícola: solo lectura
    useAuthStore.getState().setSession(mockDb.users[3]);
    const r3 = renderTerrainPage();
    await waitFor(() => {
      expect(screen.getByTestId('terrain-3d-canvas-container')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('open-dem-upload-btn')).not.toBeInTheDocument();
    r3.unmount();

    // Usuario de consulta: solo lectura
    useAuthStore.getState().setSession(mockDb.users[4]);
    renderTerrainPage();
    await waitFor(() => {
      expect(screen.getByTestId('terrain-3d-canvas-container')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('open-dem-upload-btn')).not.toBeInTheDocument();
  });

  it('sincroniza cambio de superficie temática, visibilidad/opacidad de capas y vista 3D ↔ 2D', async () => {
    const user = userEvent.setup();
    renderTerrainPage();

    await waitFor(() => {
      expect(screen.getByTestId('terrain-3d-canvas-container')).toBeInTheDocument();
    });

    // Cambiar superficie a Pendientes (RF-05)
    await user.click(screen.getByTestId('surface-mode-slope'));
    expect(screen.getByTestId('terrain-3d-canvas-container')).toHaveAttribute(
      'data-surface',
      'slope',
    );

    // Activar vectores de flujo D8 y confirmar slider de opacidad
    const flowToggle = screen.getByTestId('toggle-layer-flowVectors');
    expect(flowToggle).not.toBeChecked();
    await user.click(flowToggle);
    expect(flowToggle).toBeChecked();
    expect(screen.getByTestId('opacity-layer-flowVectors')).toBeInTheDocument();

    // Cambiar a Mapa 2D conservando modo de superficie 'slope'
    await user.click(screen.getByTestId('view-mode-2d'));
    expect(screen.getByTestId('terrain-2d-map-container')).toHaveAttribute(
      'data-surface',
      'slope',
    );
  });

  it('muestra estadísticas del relieve, metadatos DEM completos y maneja el modal de validación local', async () => {
    const user = userEvent.setup();
    renderTerrainPage();

    await waitFor(() => {
      expect(screen.getByTestId('terrain-tab-analysis')).toBeInTheDocument();
    });

    // Pestaña Análisis
    await user.click(screen.getByTestId('terrain-tab-analysis'));
    expect(screen.getByText(/Estadísticas del relieve/i)).toBeInTheDocument();
    expect(screen.getByText(/Distribución de pendientes/i)).toBeInTheDocument();
    expect(screen.getByText(/Perfil de elevación/i)).toBeInTheDocument();

    // Pestaña Metadatos DEM
    await user.click(screen.getByTestId('terrain-tab-metadata'));
    expect(screen.getByText('EPSG:4326')).toBeInTheDocument();
    expect(screen.getByText('-9999')).toBeInTheDocument();

    // Modal de validación local DEM
    await user.click(screen.getByTestId('open-dem-upload-btn'));
    const fileInput = screen.getByTestId('dem-file-upload-input');
    const mockTif = new File(['abc'], 'terreno_demo.tif', { type: 'image/tiff' });
    await user.upload(fileInput, mockTif);

    await waitFor(() => {
      expect(screen.getByTestId('dem-validation-result')).toBeInTheDocument();
    });
    expect(screen.getByText(/Sin procesar en servidor/i)).toBeInTheDocument();
    expect(screen.getByText(/No extraídos/i)).toBeInTheDocument();
  });

  it('acepta capas externas mediante HydrologyOverlayContract (RF-02.10) y degrada a 2D sin WebGL', async () => {
    const user = userEvent.setup();
    const toggleSpy = vi.fn();
    const contract: HydrologyOverlayContract = {
      layers: [
        {
          id: 'ext-rf07-sample',
          label: 'Capa externa RF-07 (prueba)',
          parcelId: 'parc-001',
          visible: true,
          opacity: 0.8,
          provenance: 'estimated',
          isDemoData: true,
          color: '#0369A1',
          geojson: { type: 'FeatureCollection', features: [] },
        },
      ],
      onToggleLayer: toggleSpy,
    };

    window.__HYDROTERRA_FORCE_NO_WEBGL__ = true;
    renderTerrainPage(contract);

    await waitFor(() => {
      expect(screen.getByTestId('terrain-webgl-fallback')).toBeInTheDocument();
    });
    expect(screen.getAllByText('Capa externa RF-07 (prueba)').length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole('button', { name: /Cambiar a Mapa 2D/i }));
    expect(screen.getByTestId('terrain-2d-map-container')).toBeInTheDocument();
  });
});

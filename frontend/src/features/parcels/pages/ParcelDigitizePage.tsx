import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Check, Edit2, Pentagon, Plus, Save, Trash2, Undo2 } from 'lucide-react';
import { Badge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { FormField, Input, Select, Textarea } from '@/shared/components/FormControls';
import { ConfirmDialog } from '@/shared/components/Modal';
import { createRasterStyle } from '@/shared/components/map/mapStyles';
import { MapboxDrawAdapter } from '@/features/parcels/map/mapboxDrawAdapter';
import {
  useCreateParcelMutation,
  useParcelsQuery,
  useUpdateParcelMutation,
} from '@/features/parcels/hooks/useParcels';
import { useUiStore } from '@/shared/stores/useUiStore';
import type { DataProvenance } from '@/shared/types/domain.types';
import {
  buildGeoPolygon,
  computePolygonCenter,
  openRing,
  validateCoordinatePair,
  validatePolygonVertices,
} from '@/shared/utils/geometry';

export function ParcelDigitizePage({ mode }: { mode: 'new' | 'edit' }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const { data: parcels = [] } = useParcelsQuery();
  const createMutation = useCreateParcelMutation();
  const updateMutation = useUpdateParcelMutation();
  const setActiveParcelId = useUiStore((s) => s.setActiveParcelId);
  const addToast = useUiStore((s) => s.addToast);

  const existingParcel = useMemo(
    () => (mode === 'edit' ? parcels.find((p) => p.id === id) ?? null : null),
    [mode, parcels, id],
  );

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const adapterRef = useRef<MapboxDrawAdapter | null>(null);

  const [vertices, setVertices] = useState<[number, number][]>(() =>
    existingParcel ? openRing(existingParcel.geometry.coordinates[0]) : [],
  );
  const [name, setName] = useState(existingParcel?.name ?? '');
  const [municipality, setMunicipality] = useState(existingParcel?.municipality ?? '');
  const [elevationMsl, setElevationMsl] = useState(
    existingParcel ? String(existingParcel.elevationMsl) : '',
  );
  const [description, setDescription] = useState(existingParcel?.description ?? '');
  const [provenance, setProvenance] = useState<DataProvenance>(
    existingParcel?.provenance ?? 'estimated',
  );
  const [editReason, setEditReason] = useState('');

  // Campos explícitos con etiquetas visibles completas para Latitud y Longitud
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [drawRuntimeError, setDrawRuntimeError] = useState<string | null>(null);

  const validation = useMemo(() => validatePolygonVertices(vertices), [vertices]);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const initialCenter: [number, number] = existingParcel?.center ?? [-93.2265, 16.2082];
    const map = new maplibregl.Map({
      container,
      style: createRasterStyle('satellite'),
      center: initialCenter,
      zoom: 14.8,
      attributionControl: false,
    });
    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-left');
    map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-right');

    const adapter = new MapboxDrawAdapter();
    adapterRef.current = adapter;

    map.on('load', () => {
      try {
        adapter.mount(map, {
          onVerticesChange: (nextVertices) => {
            setVertices(nextVertices);
            setIsDirty(true);
          },
        });
        if (existingParcel) {
          adapter.setVertices(openRing(existingParcel.geometry.coordinates[0]));
        }
      } catch (err) {
        setDrawRuntimeError(
          err instanceof Error ? err.message : 'Error al inicializar Mapbox GL Draw en MapLibre.',
        );
      }
    });

    return () => {
      adapter.unmount();
      map.remove();
      mapRef.current = null;
      adapterRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function syncVerticesToMap(next: [number, number][]) {
    setVertices(next);
    setIsDirty(true);
    adapterRef.current?.setVertices(next);
  }

  function handleAddManualCoordinate() {
    setManualError(null);
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    const check = validateCoordinatePair(lat, lng);
    if (!check.valid) {
      setManualError(check.error ?? 'Coordenadas inválidas.');
      return;
    }
    const next: [number, number][] = [...vertices, [Number(lng.toFixed(6)), Number(lat.toFixed(6))]];
    syncVerticesToMap(next);
    mapRef.current?.panTo([lng, lat]);
    setManualLat('');
    setManualLng('');
  }

  function handleUndoVertex() {
    if (vertices.length === 0) return;
    syncVerticesToMap(vertices.slice(0, -1));
  }

  function handleClearGeometry() {
    setVertices([]);
    setIsDirty(true);
    adapterRef.current?.clear();
  }

  function handleCancel() {
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    navigate('/parcels');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validation.valid) {
      addToast(validation.message, 'error');
      return;
    }
    const elevNum = Number(elevationMsl);
    if (!Number.isFinite(elevNum)) {
      addToast('Ingresa una elevación numérica válida en m.s.n.m.', 'error');
      return;
    }

    const geometry = buildGeoPolygon(vertices);
    const center = computePolygonCenter(vertices);

    try {
      if (mode === 'edit' && existingParcel) {
        await updateMutation.mutateAsync({
          parcelId: existingParcel.id,
          input: {
            name: name.trim(),
            elevationMsl: elevNum,
            areaHa: validation.areaHa,
            areaM2: validation.areaM2,
            description: description.trim(),
            center,
            geometry,
            reason: editReason.trim(),
          },
        });
        setActiveParcelId(existingParcel.id);
        addToast('Parcela actualizada en el adaptador local.', 'success');
      } else {
        const created = await createMutation.mutateAsync({
          name: name.trim(),
          municipality: municipality.trim() || 'Chiapas',
          region: `${municipality.trim() || 'Zona agrícola'}, Chiapas`,
          elevationMsl: elevNum,
          areaHa: validation.areaHa,
          areaM2: validation.areaM2,
          description: description.trim(),
          center,
          geometry,
          provenance,
        });
        setActiveParcelId(created.id);
        addToast(`Parcela "${created.name}" registrada en el adaptador local.`, 'success');
      }
      setIsDirty(false);
      navigate('/parcels');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Error al guardar la parcela.', 'error');
    }
  }

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1fr_460px] lg:overflow-hidden">
      {/* Lienzo MapLibre + Mapbox GL Draw (barra arriba del mapa en móvil/tablet para no taparlo) */}
      <div className="relative flex min-h-[340px] flex-col bg-slate-200 lg:block lg:min-h-0">
        <div className="z-20 border-b border-border-subtle bg-surface-card p-3 lg:absolute lg:left-3 lg:top-3 lg:max-w-[440px] lg:rounded-md lg:border lg:shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-brand-forest">
              {mode === 'edit' ? 'Edición de linderos 2D' : 'Delimitación de polígono 2D'}
            </span>
            <Badge variant={validation.valid ? 'success' : 'neutral'}>
              {validation.vertexCount} {validation.vertexCount === 1 ? 'vértice' : 'vértices'}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-ink-secondary">
            Haz clic sobre el mapa para marcar vértices y doble clic para cerrar el polígono, o
            ingresa coordenadas manualmente en el formulario.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Badge variant="hydro">Área preliminar: {validation.areaHa.toFixed(2)} ha</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => adapterRef.current?.startPolygonMode()}
            >
              <Pentagon className="h-3.5 w-3.5" aria-hidden="true" /> Dibujar
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={vertices.length < 3}
              onClick={() => adapterRef.current?.enterEditVerticesMode()}
            >
              <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Editar vértices
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={vertices.length === 0}
              onClick={handleUndoVertex}
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> Deshacer
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={vertices.length === 0}
              onClick={handleClearGeometry}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Limpiar
            </Button>
          </div>
        </div>

        <div
          ref={mapContainerRef}
          className="min-h-[260px] flex-1 lg:h-full lg:w-full"
          aria-label="Mapa de digitalización de parcela"
        />

        {drawRuntimeError && (
          <div
            role="alert"
            className="absolute bottom-14 left-3 right-3 z-30 rounded border border-[#DC2626] bg-status-error-bg p-3 text-xs font-semibold text-status-error"
          >
            Incompatibilidad detectada en motor de dibujo: {drawRuntimeError}
          </div>
        )}
      </div>

      {/* Formulario lateral con barra fija inferior para Guardar / Cancelar */}
      <div className="flex min-h-0 flex-col border-t border-border-subtle bg-surface-card lg:border-l lg:border-t-0">
        <div className="border-b border-border-light px-5 py-4">
          <h1 className="text-xl font-extrabold text-ink-primary">
            {mode === 'edit' ? 'Editar parcela agrícola' : 'Registrar nueva parcela'}
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            El área mostrada es preliminar sobre esfera; la validación espacial definitiva se
            ejecutará en PostGIS.
          </p>
        </div>

        <form
          id="parcel-digitize-form"
          onSubmit={(e) => void handleSubmit(e)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* Estado de validación topológica */}
            <div
              role="status"
              data-testid="topology-status"
              className={
                validation.status === 'valid'
                  ? 'rounded-md border border-[#16A34A] bg-status-success-bg p-3 text-[13px] font-medium text-status-success'
                  : validation.status === 'invalid'
                    ? 'rounded-md border border-[#DC2626] bg-status-error-bg p-3 text-[13px] font-medium text-status-error'
                    : validation.status === 'incomplete'
                      ? 'rounded-md border border-[#D97706] bg-status-warning-bg p-3 text-[13px] font-medium text-status-warning'
                      : 'rounded-md border border-border-interactive bg-surface-bg p-3 text-[13px] font-medium text-ink-primary'
              }
            >
              {validation.status === 'valid' && (
                <Check className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
              )}
              {validation.message}
            </div>

            <FormField label="Nombre de la parcela" htmlFor="parcel-name" required>
              <Input
                id="parcel-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Ej. Rancho San Isidro — Lote Norte"
                required
              />
            </FormField>

            {mode === 'new' && (
              <FormField label="Municipio o localidad" htmlFor="parcel-municipality">
                <Input
                  id="parcel-municipality"
                  value={municipality}
                  onChange={(e) => {
                    setMunicipality(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Ej. Villaflores, Tapachula, Ocozocoautla"
                />
              </FormField>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Elevación del terreno" htmlFor="parcel-elevation" required>
                <Input
                  id="parcel-elevation"
                  type="number"
                  step="1"
                  unit="m.s.n.m."
                  value={elevationMsl}
                  onChange={(e) => {
                    setElevationMsl(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Ej. 560"
                  required
                />
              </FormField>

              <FormField label="Superficie aproximada" htmlFor="parcel-area-readonly">
                <Input
                  id="parcel-area-readonly"
                  value={validation.areaHa.toFixed(2)}
                  unit="ha"
                  disabled
                />
              </FormField>
            </div>

            {/* Entrada manual de coordenadas con etiquetas visibles completas */}
            <div className="space-y-3 rounded-md border border-border-light bg-surface-bg p-3.5">
              <div className="text-sm font-bold text-ink-primary">
                Agregar vértice por coordenadas (WGS84)
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Latitud (grados decimales)" htmlFor="manual-lat">
                  <Input
                    id="manual-lat"
                    type="number"
                    step="0.000001"
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                    placeholder="Ej. 16.208200"
                    hasError={Boolean(manualError)}
                  />
                </FormField>
                <FormField label="Longitud (grados decimales)" htmlFor="manual-lng">
                  <Input
                    id="manual-lng"
                    type="number"
                    step="0.000001"
                    value={manualLng}
                    onChange={(e) => setManualLng(e.target.value)}
                    placeholder="Ej. -93.226500"
                    hasError={Boolean(manualError)}
                  />
                </FormField>
              </div>
              {manualError && (
                <p role="alert" className="text-xs font-semibold text-status-error">
                  {manualError}
                </p>
              )}
              <Button variant="outline" size="sm" onClick={handleAddManualCoordinate}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Añadir vértice al polígono
              </Button>
            </div>

            {mode === 'new' && (
              <FormField label="Procedencia de la geometría" htmlFor="parcel-provenance">
                <Select
                  id="parcel-provenance"
                  value={provenance}
                  onChange={(e) => {
                    setProvenance(e.target.value as DataProvenance);
                    setIsDirty(true);
                  }}
                >
                  <option value="measured">Medido en campo</option>
                  <option value="estimated">Estimado sobre imagen</option>
                  <option value="unknown">Procedencia desconocida</option>
                </Select>
              </FormField>
            )}

            <FormField label="Descripción de la parcela" htmlFor="parcel-desc">
              <Textarea
                id="parcel-desc"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Referencias de acceso, linderos y drenaje natural..."
              />
            </FormField>

            {mode === 'edit' && (
              <FormField label="Motivo de la modificación" htmlFor="parcel-edit-reason">
                <Input
                  id="parcel-edit-reason"
                  value={editReason}
                  onChange={(e) => {
                    setEditReason(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Ej. Ajuste de lindero norte tras verificación"
                />
              </FormField>
            )}
          </div>

          {/* Barra fija inferior: botones Guardar y Cancelar siempre visibles y accesibles */}
          <div className="flex items-center justify-end gap-3 border-t border-border-subtle bg-surface-bg px-5 py-3.5">
            <Button variant="outline" onClick={handleCancel}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!validation.valid || createMutation.isPending || updateMutation.isPending}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {mode === 'edit' ? 'Guardar cambios' : 'Registrar parcela'}
            </Button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Descartar cambios"
        message="Tienes cambios sin guardar en el polígono o los datos de la parcela. ¿Deseas salir y descartarlos?"
        confirmLabel="Descartar y salir"
        onConfirm={() => {
          setIsDirty(false);
          navigate('/parcels');
        }}
      />
    </div>
  );
}

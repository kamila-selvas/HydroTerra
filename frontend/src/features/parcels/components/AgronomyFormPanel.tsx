import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { ProvenanceBadge } from '@/shared/components/Badge';
import { Button } from '@/shared/components/Button';
import { FormField, Input, Select, Textarea } from '@/shared/components/FormControls';
import { useUpdateAgronomyMutation } from '@/features/parcels/hooks/useParcels';
import { useUiStore } from '@/shared/stores/useUiStore';
import type {
  DataProvenance,
  Parcel,
  ParcelAgronomy,
  SoilTexture,
} from '@/shared/types/domain.types';

const SURFACE_OPTIONS: {
  key: ParcelAgronomy['surfaceConditions'][number];
  label: string;
}[] = [
  { key: 'suelo_desnudo', label: 'Suelo desnudo' },
  { key: 'vegetacion', label: 'Vegetación' },
  { key: 'caminos', label: 'Caminos' },
  { key: 'otras', label: 'Otras coberturas' },
];

export function AgronomyFormPanel({
  parcel,
  canEdit,
  onDirtyChange,
}: {
  parcel: Parcel;
  canEdit: boolean;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [form, setForm] = useState<ParcelAgronomy>(() => structuredClone(parcel.agronomy));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const updateMutation = useUpdateAgronomyMutation();
  const addToast = useUiStore((s) => s.addToast);

  useEffect(() => {
    setForm(structuredClone(parcel.agronomy));
    setIsDirty(false);
    setErrorMsg(null);
    onDirtyChange?.(false);
  }, [parcel, onDirtyChange]);

  function updateField<K extends keyof ParcelAgronomy>(key: K, value: ParcelAgronomy[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    onDirtyChange?.(true);
  }

  function toggleSurface(key: ParcelAgronomy['surfaceConditions'][number]) {
    const exists = form.surfaceConditions.includes(key);
    const next = exists
      ? form.surfaceConditions.filter((k) => k !== key)
      : [...form.surfaceConditions, key];
    updateField('surfaceConditions', next);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!Number.isFinite(form.infiltrationRateMmHr) || form.infiltrationRateMmHr < 0) {
      setErrorMsg('La capacidad de infiltración debe ser un número mayor o igual a 0 mm/h.');
      return;
    }
    if (form.vegetativeCoverPercent < 0 || form.vegetativeCoverPercent > 100) {
      setErrorMsg('La cobertura vegetal debe ubicarse entre 0% y 100%.');
      return;
    }

    try {
      await updateMutation.mutateAsync({ parcelId: parcel.id, agronomy: form });
      setIsDirty(false);
      onDirtyChange?.(false);
      addToast('Características agrícolas guardadas en el adaptador local.', 'success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col space-y-4">
      <div className="rounded border border-border-subtle bg-surface-bg px-3 py-2 text-[12.5px] text-ink-secondary">
        Los catálogos agronómicos detallados permanecen abiertos hasta validación técnica del equipo.
      </div>

      {/* Sección 1: Identificación del suelo */}
      <fieldset className="space-y-3 rounded-md border border-border-light bg-surface-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-light pb-2">
          <legend className="text-sm font-bold text-ink-primary">1. Identificación del suelo</legend>
          <ProvenanceBadge provenance={form.soilTypeProvenance} />
        </div>

        <FormField
          label="Tipo de suelo"
          htmlFor="agro-soil-type"
          hint="Registro abierto (sin imponer una taxonomía cerrada)."
        >
          <Input
            id="agro-soil-type"
            value={form.soilType}
            onChange={(e) => updateField('soilType', e.target.value)}
            placeholder="Ej. Vertisol, Andosol, suelo de ladera..."
            disabled={!canEdit}
          />
        </FormField>

        <FormField label="Textura del suelo" htmlFor="agro-texture" required>
          <Select
            id="agro-texture"
            value={form.texture}
            onChange={(e) => updateField('texture', e.target.value as SoilTexture)}
            disabled={!canEdit}
          >
            <option value="arenoso">Arenoso</option>
            <option value="arcilloso">Arcilloso</option>
            <option value="limoso">Limoso</option>
            <option value="franco">Franco</option>
          </Select>
        </FormField>

        <FormField label="Procedencia de datos del suelo" htmlFor="agro-soil-prov">
          <Select
            id="agro-soil-prov"
            value={form.soilTypeProvenance}
            onChange={(e) => updateField('soilTypeProvenance', e.target.value as DataProvenance)}
            disabled={!canEdit}
          >
            <option value="measured">Medido en campo</option>
            <option value="estimated">Estimado</option>
            <option value="unknown">Procedencia desconocida</option>
          </Select>
        </FormField>
      </fieldset>

      {/* Sección 2: Propiedades hidráulicas */}
      <fieldset className="space-y-3 rounded-md border border-border-light bg-surface-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-light pb-2">
          <legend className="text-sm font-bold text-ink-primary">2. Infiltración y permeabilidad</legend>
          <ProvenanceBadge provenance={form.infiltrationProvenance} />
        </div>

        <FormField label="Capacidad de infiltración" htmlFor="agro-infiltration" required>
          <Input
            id="agro-infiltration"
            type="number"
            step="0.1"
            min="0"
            unit="mm/h"
            value={form.infiltrationRateMmHr}
            onChange={(e) => updateField('infiltrationRateMmHr', Number(e.target.value))}
            disabled={!canEdit}
          />
        </FormField>

        <FormField label="Procedencia de infiltración" htmlFor="agro-inf-prov">
          <Select
            id="agro-inf-prov"
            value={form.infiltrationProvenance}
            onChange={(e) => updateField('infiltrationProvenance', e.target.value as DataProvenance)}
            disabled={!canEdit}
          >
            <option value="measured">Medido en campo</option>
            <option value="estimated">Estimado</option>
            <option value="unknown">Procedencia desconocida</option>
          </Select>
        </FormField>

        <FormField label="Características de permeabilidad" htmlFor="agro-permeability">
          <Input
            id="agro-permeability"
            value={form.permeability}
            onChange={(e) => updateField('permeability', e.target.value)}
            placeholder="Ej. Lenta, moderada, alta..."
            disabled={!canEdit}
          />
        </FormField>
      </fieldset>

      {/* Sección 3: Cultivo y condiciones superficiales */}
      <fieldset className="space-y-3 rounded-md border border-border-light bg-surface-card p-4">
        <legend className="w-full border-b border-border-light pb-2 text-sm font-bold text-ink-primary">
          3. Cultivo, cobertura y superficie
        </legend>

        <FormField label="Tipo de cultivo establecido" htmlFor="agro-crop">
          <Input
            id="agro-crop"
            value={form.currentCrop}
            onChange={(e) => updateField('currentCrop', e.target.value)}
            placeholder="Ej. Maíz de temporal, café bajo sombra..."
            disabled={!canEdit}
          />
        </FormField>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="agro-cover" className="text-sm font-semibold text-ink-primary">
              Cobertura vegetal
            </label>
            <span className="font-mono text-sm font-bold text-brand-forest">
              {form.vegetativeCoverPercent}%
            </span>
          </div>
          <input
            id="agro-cover"
            type="range"
            min={0}
            max={100}
            value={form.vegetativeCoverPercent}
            onChange={(e) => updateField('vegetativeCoverPercent', Number(e.target.value))}
            disabled={!canEdit}
            className="w-full accent-brand-forest"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-semibold text-ink-primary">
            Condiciones de la superficie
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SURFACE_OPTIONS.map((opt) => (
              <label
                key={opt.key}
                className="flex items-center gap-2 rounded border border-border-light bg-surface-bg px-3 py-2 text-sm text-ink-primary"
              >
                <input
                  type="checkbox"
                  checked={form.surfaceConditions.includes(opt.key)}
                  onChange={() => toggleSurface(opt.key)}
                  disabled={!canEdit}
                  className="h-4 w-4 accent-brand-forest"
                />
                {opt.label}
              </label>
            ))}
          </div>
          {form.surfaceConditions.includes('otras') && (
            <FormField
              label="Especificar otras coberturas superficiales"
              htmlFor="agro-other-surface"
            >
              <Input
                id="agro-other-surface"
                value={form.otherSurfaceCondition ?? ''}
                onChange={(e) => updateField('otherSurfaceCondition', e.target.value)}
                placeholder="Ej. acochado plástico, rocas expuestas, drenes revestidos..."
                disabled={!canEdit}
              />
            </FormField>
          )}
        </div>
      </fieldset>

      {/* Sección 4: Prácticas agrícolas */}
      <fieldset className="space-y-3 rounded-md border border-border-light bg-surface-card p-4">
        <legend className="w-full border-b border-border-light pb-2 text-sm font-bold text-ink-primary">
          4. Prácticas agrícolas
        </legend>
        <FormField
          label="Labranza, terrazas y manejo"
          htmlFor="agro-practices"
          hint="Ej. labranza convencional, labranza mínima, terrazas, curvas de nivel."
        >
          <Textarea
            id="agro-practices"
            value={form.agriculturalPractices}
            onChange={(e) => updateField('agriculturalPractices', e.target.value)}
            disabled={!canEdit}
          />
        </FormField>
      </fieldset>

      {errorMsg && (
        <div
          role="alert"
          className="rounded border border-[#DC2626] bg-status-error-bg px-3 py-2 text-sm font-semibold text-status-error"
        >
          {errorMsg}
        </div>
      )}

      {/* Barra fija inferior para mantener Guardar/Cancelar siempre accesibles */}
      {canEdit ? (
        <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-2.5 border-t border-border-subtle bg-surface-card px-1 py-3">
          <Button
            variant="outline"
            disabled={!isDirty || updateMutation.isPending}
            onClick={() => {
              setForm(structuredClone(parcel.agronomy));
              setIsDirty(false);
              onDirtyChange?.(false);
            }}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={!isDirty || updateMutation.isPending}>
            <Save className="h-4 w-4" aria-hidden="true" />
            {updateMutation.isPending ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      ) : (
        <div className="rounded border border-border-subtle bg-surface-subtle px-3 py-2.5 text-center text-[13px] text-ink-secondary">
          Modo solo lectura. Se requieren permisos de edición para modificar suelos o cultivos.
        </div>
      )}
    </form>
  );
}

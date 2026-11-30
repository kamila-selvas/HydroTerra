import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { createRasterStyle } from '@/shared/components/map/mapStyles';
import { useUiStore } from '@/shared/stores/useUiStore';
import type { Estacion } from '../types';

const CHIAPAS_CENTER: [number, number] = [-92.5, 16.4];

function buildMarkerEl(station: Estacion, selected: boolean): HTMLElement {
  const wrap = document.createElement('div');
  wrap.setAttribute('data-station-id', station.id);
  wrap.style.cssText = 'position:relative; cursor:pointer;';

  const dot = document.createElement('div');
  const size = selected ? 22 : 14;
  const bg = station.activa ? (selected ? '#0369A1' : '#0EA5E9') : '#94A3B8';
  const border = station.activa ? '#14532D' : '#64748B';
  const shadow = selected
    ? '0 0 0 5px rgba(3,105,161,0.32), 0 2px 6px rgba(0,0,0,0.4)'
    : '0 1px 4px rgba(0,0,0,0.3)';

  dot.style.cssText = `
    width:${size}px; height:${size}px; border-radius:50%;
    background:${bg}; border:2px solid ${border};
    box-shadow:${shadow}; transition:all 0.18s;
    display:flex; align-items:center; justify-content:center;
  `;

  wrap.appendChild(dot);
  return wrap;
}

function buildPopupHtml(station: Estacion): string {
  const statusColor = station.activa ? '#166534' : '#64748B';
  const statusLabel = station.activa ? '● Activa' : '○ Inactiva';
  const precip =
    station.ultimaPrecipitacion_mm !== undefined
      ? `${station.ultimaPrecipitacion_mm.toFixed(1)} mm`
      : '—';
  return `
    <div style="font-family:Inter,sans-serif;font-size:12px;min-width:165px;line-height:1.55;">
      <div style="font-weight:700;color:#0369A1;margin-bottom:2px;">${station.nombre}</div>
      <div style="color:#475569;">${station.clave} · ${station.municipio}</div>
      <div style="color:${statusColor};font-size:11px;font-weight:600;">${statusLabel}</div>
      <div style="color:#1E293B;font-size:11px;">↑ ${station.altitud_m} m.s.n.m.</div>
      <div style="color:#1E293B;font-size:11px;">Última: <strong>${precip}</strong></div>
    </div>
  `;
}

interface StationMapProps {
  stations: Estacion[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}

export function StationMap({
  stations,
  selectedId,
  onSelect,
  className = '',
}: StationMapProps) {
  const mapBaseLayer = useUiStore((s) => s.mapBaseLayer);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const hasFittedInitialRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: createRasterStyle(mapBaseLayer === 'satellite' ? 'osm' : mapBaseLayer),
      center: CHIAPAS_CENTER,
      zoom: 7,
      minZoom: 5,
      maxZoom: 16,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    map.on('load', () => {
      mapRef.current = map;
      setMapReady(true);
    });

    const markers = markersRef.current;

    return () => {
      setMapReady(false);
      markers.forEach((m) => m.remove());
      markers.clear();
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
      hasFittedInitialRef.current = false;
    };
  }, [mapBaseLayer]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || hasFittedInitialRef.current || stations.length === 0) {
      return;
    }
    const bounds = new maplibregl.LngLatBounds();
    stations.forEach((s) => {
      bounds.extend([s.coordenadas.lng, s.coordenadas.lat]);
    });
    mapRef.current.fitBounds(bounds, { padding: 50, maxZoom: 12, duration: 0 });
    hasFittedInitialRef.current = true;
  }, [mapReady, stations]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    stations.forEach((station) => {
      const el = buildMarkerEl(station, station.id === selectedId);
      const popup = new maplibregl.Popup({
        offset: 14,
        closeButton: false,
        closeOnClick: false,
      }).setHTML(buildPopupHtml(station));

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([station.coordenadas.lng, station.coordenadas.lat])
        .addTo(mapRef.current!);

      el.addEventListener('mouseenter', () => {
        popupRef.current?.remove();
        popup
          .setLngLat([station.coordenadas.lng, station.coordenadas.lat])
          .addTo(mapRef.current!);
        popupRef.current = popup;
      });
      el.addEventListener('mouseleave', () => {
        popup.remove();
      });
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelect(station.id);
      });

      markersRef.current.set(station.id, marker);
    });
  }, [mapReady, stations, selectedId, onSelect]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !selectedId) return;
    const station = stations.find((s) => s.id === selectedId);
    if (!station) return;
    mapRef.current.flyTo({
      center: [station.coordenadas.lng, station.coordenadas.lat],
      zoom: Math.max(mapRef.current.getZoom(), 10),
      duration: 900,
      essential: true,
    });
  }, [mapReady, selectedId, stations]);

  return (
    <div className={`relative h-full w-full ${className}`}>
      <div ref={containerRef} className="h-full w-full" />

      <div className="pointer-events-none absolute bottom-8 right-2 space-y-1 rounded border border-border-subtle bg-surface-card/95 p-2 text-xs shadow-sm">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 shrink-0 rounded-full border-2 border-brand-forest bg-hydro" />
          <span className="font-medium text-ink-primary">Activa</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 shrink-0 rounded-full border-2 border-slate-500 bg-slate-400" />
          <span className="font-medium text-ink-primary">Inactiva</span>
        </div>
      </div>

      {!mapReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-hydro-tint">
          <div className="flex flex-col items-center gap-2 text-hydro">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-hydro border-t-transparent" />
            <span className="text-sm font-medium">Cargando mapa…</span>
          </div>
        </div>
      )}
    </div>
  );
}

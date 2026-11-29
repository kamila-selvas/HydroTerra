import { useEffect, useRef, useState, useCallback } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { Estacion } from '../types'

// ─── Mapa OSM raster (sin API key) ──────────────────────────────────────────

const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  glyphs: 'https://fonts.openmaptiles.org/{fontstack}/{range}.pbf',
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxzoom: 19,
    },
  },
  layers: [{ id: 'osm-layer', type: 'raster', source: 'osm' }],
}

// Centro aproximado de Chiapas
const CHIAPAS_CENTER: [number, number] = [-92.5, 16.4]

// ─── Helpers de marcadores ───────────────────────────────────────────────────

function buildMarkerEl(station: Estacion, selected: boolean): HTMLElement {
  const wrap = document.createElement('div')
  wrap.setAttribute('data-station-id', station.id)
  wrap.style.cssText = 'position:relative; cursor:pointer;'

  const dot = document.createElement('div')
  const size = selected ? 22 : 14
  const bg = station.activa
    ? selected
      ? '#1d4ed8'
      : '#3b82f6'
    : '#9ca3af'
  const border = station.activa ? '#1e40af' : '#6b7280'
  const shadow = selected
    ? '0 0 0 5px rgba(59,130,246,0.35), 0 2px 6px rgba(0,0,0,0.4)'
    : '0 1px 4px rgba(0,0,0,0.3)'

  dot.style.cssText = `
    width:${size}px; height:${size}px; border-radius:50%;
    background:${bg}; border:2px solid ${border};
    box-shadow:${shadow}; transition:all 0.18s;
    display:flex; align-items:center; justify-content:center;
  `

  if (!station.activa) {
    const inner = document.createElement('div')
    inner.style.cssText =
      'width:5px;height:5px;border-radius:50%;background:#6b7280;opacity:0.6;'
    dot.appendChild(inner)
  }

  wrap.appendChild(dot)
  return wrap
}

function buildPopupHtml(station: Estacion): string {
  const statusColor = station.activa ? '#16a34a' : '#9ca3af'
  const statusLabel = station.activa ? '● Activa' : '○ Inactiva'
  const precip =
    station.ultimaPrecipitacion_mm !== undefined
      ? `${station.ultimaPrecipitacion_mm.toFixed(1)} mm`
      : '—'
  return `
    <div style="font-family:Inter,sans-serif;font-size:12px;min-width:160px;line-height:1.6;">
      <div style="font-weight:600;color:#1d4ed8;margin-bottom:2px;">${station.nombre}</div>
      <div style="color:#6b7280;">${station.clave} · ${station.municipio}</div>
      <div style="color:${statusColor};font-size:11px;">${statusLabel}</div>
      <div style="color:#374151;font-size:11px;">↑ ${station.altitud_m} m.s.n.m.</div>
      <div style="color:#374151;font-size:11px;">Última: <strong>${precip}</strong></div>
    </div>
  `
}

// ─── Componente ──────────────────────────────────────────────────────────────

interface StationMapProps {
  stations: Estacion[]
  selectedId: string | null
  onSelect: (id: string) => void
  className?: string
}

export function StationMap({
  stations,
  selectedId,
  onSelect,
  className = '',
}: StationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map())
  const popupRef = useRef<maplibregl.Popup | null>(null)
  const hasFittedInitialRef = useRef(false)
  const [mapReady, setMapReady] = useState(false)

  // ── Inicializar mapa ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: CHIAPAS_CENTER,
      zoom: 7,
      minZoom: 5,
      maxZoom: 16,
    })

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')

    map.on('load', () => {
      mapRef.current = map
      setMapReady(true)
    })

    return () => {
      setMapReady(false)
      markersRef.current.forEach((m) => m.remove())
      markersRef.current.clear()
      popupRef.current?.remove()
      map.remove()
      mapRef.current = null
      hasFittedInitialRef.current = false
    }
  }, [])

  // ── Ajustar vista inicial para mostrar todas las estaciones ────────────────
  useEffect(() => {
    if (!mapReady || !mapRef.current || hasFittedInitialRef.current || stations.length === 0) {
      return
    }
    const bounds = new maplibregl.LngLatBounds()
    stations.forEach((s) => {
      bounds.extend([s.coordenadas.lng, s.coordenadas.lat])
    })
    mapRef.current.fitBounds(bounds, { padding: 50, maxZoom: 12, duration: 0 })
    hasFittedInitialRef.current = true
  }, [mapReady, stations])

  // ── Redibujar marcadores cuando cambian stations o selectedId ─────────────
  useEffect(() => {
    if (!mapReady || !mapRef.current) return

    // Limpiar marcadores anteriores
    markersRef.current.forEach((m) => m.remove())
    markersRef.current.clear()

    stations.forEach((station) => {
      const el = buildMarkerEl(station, station.id === selectedId)

      const popup = new maplibregl.Popup({
        offset: 14,
        closeButton: false,
        closeOnClick: false,
        className: 'station-popup',
      }).setHTML(buildPopupHtml(station))

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([station.coordenadas.lng, station.coordenadas.lat])
        .addTo(mapRef.current!)

      // Hover → popup
      el.addEventListener('mouseenter', () => {
        popupRef.current?.remove()
        popup.setLngLat([station.coordenadas.lng, station.coordenadas.lat]).addTo(mapRef.current!)
        popupRef.current = popup
      })
      el.addEventListener('mouseleave', () => {
        popup.remove()
      })

      // Click → seleccionar
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        onSelect(station.id)
      })

      markersRef.current.set(station.id, marker)
    })
  }, [mapReady, stations, selectedId, onSelect])

  // ── Volar a la estación seleccionada ──────────────────────────────────────
  useEffect(() => {
    if (!mapReady || !mapRef.current || !selectedId) return
    const station = stations.find((s) => s.id === selectedId)
    if (!station) return
    mapRef.current.flyTo({
      center: [station.coordenadas.lng, station.coordenadas.lat],
      zoom: Math.max(mapRef.current.getZoom(), 10),
      duration: 900,
      essential: true,
    })
  }, [mapReady, selectedId, stations])

  return (
    <div className={`relative w-full h-full ${className}`}>
      <div ref={containerRef} className="w-full h-full" />

      {/* Leyenda */}
      <div className="absolute bottom-8 right-2 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-md border p-2 text-xs space-y-1 shadow-sm pointer-events-none">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-blue-500 border-2 border-blue-700 shrink-0" />
          <span className="text-gray-700 dark:text-gray-200">Activa</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-gray-400 border-2 border-gray-600 shrink-0" />
          <span className="text-gray-700 dark:text-gray-200">Inactiva</span>
        </div>
      </div>

      {/* Estado de carga */}
      {!mapReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-blue-50 dark:bg-blue-900/20">
          <div className="flex flex-col items-center gap-2 text-blue-500">
            <div className="h-8 w-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
            <span className="text-sm">Cargando mapa…</span>
          </div>
        </div>
      )}
    </div>
  )
}

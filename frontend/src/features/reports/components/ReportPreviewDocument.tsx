import { forwardRef } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { Compass, Droplets, Info, Map as MapIcon } from 'lucide-react'
import { formatDate, formatDateTime, formatNumber } from '@/shared/utils/formatters'
import { getReportTypeMeta } from '../lib/reportCatalog'
import type { ConfigReporte, ReportPreviewData } from '../types'

interface ReportPreviewDocumentProps {
  config: ConfigReporte
  data: ReportPreviewData
  authorRole: string
}

/**
 * Vista previa en vivo tipo documento A4.
 * Siempre renderiza en fondo blanco y texto oscuro para fidelidad de impresión/PDF
 * incluso cuando la aplicación está en modo oscuro.
 */
export const ReportPreviewDocument = forwardRef<HTMLDivElement, ReportPreviewDocumentProps>(
  function ReportPreviewDocument({ config, data, authorRole }, ref) {
    const meta = getReportTypeMeta(config.tipo)
    const bloques = meta.bloquesIncluidos
    const { secciones } = config

    const indiceItems: string[] = []
    if (bloques.includes('topografia')) indiceItems.push('Análisis Topográfico y de Pendientes (DEM)')
    if (bloques.includes('precipitacion')) indiceItems.push('Análisis de Precipitación del Periodo')
    if (bloques.includes('flujo_escurrimiento'))
      indiceItems.push('Dirección de Flujo y Volumen de Escurrimiento (SCS-CN)')
    if (bloques.includes('susceptibilidad'))
      indiceItems.push('Zonas Susceptibles a Inundación y Erosión')
    if (config.observaciones?.trim()) indiceItems.push('Observaciones y Recomendaciones Técnicas')

    const volumenChartData = data.escenariosEvaluados.map((r) => ({
      nombre: r.escenario.nombre,
      escurrido_m3: r.volumenEscurrido_m3,
      infiltrado_m3: r.volumenInfiltrado_m3,
    }))

    return (
      <div className="rounded-xl border bg-slate-200/70 dark:bg-slate-800/60 p-3 sm:p-6 overflow-x-auto">
        <div
          ref={ref}
          className="mx-auto w-full max-w-[794px] bg-white text-slate-900 shadow-lg rounded-md border border-slate-200 p-6 sm:p-10 space-y-7"
        >
          {/* ─── BLOQUE 1: PORTADA ────────────────────────────────────────────── */}
          <section
            data-pdf-block
            className="border-b-2 border-blue-700 pb-6 space-y-5 bg-white"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-700 text-white">
                  <Droplets className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-blue-800 tracking-tight">HydroTerra</p>
                  <p className="text-[11px] text-slate-500">
                    Plataforma Web de Análisis del Escurrimiento Superficial
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-semibold text-blue-800">
                {meta.rf}
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Reporte Técnico · {meta.nombre}
              </p>
              <h1 className="text-2xl font-bold text-slate-900 leading-tight">{config.titulo}</h1>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs">
              <div>
                <p className="text-slate-500">Parcela agrícola</p>
                <p className="font-semibold text-slate-900 mt-0.5">{data.parcela.nombre}</p>
                <p className="text-[11px] text-slate-500">{data.parcela.municipio}, Chiapas</p>
              </div>
              <div>
                <p className="text-slate-500">Características fisiográficas</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {formatNumber(data.parcela.area_ha, 1)} ha · CN {data.parcela.cn}
                </p>
                <p className="text-[11px] text-slate-500">
                  Pendiente {formatNumber(data.parcela.pendiente_pct, 1)}% · {data.parcela.suelo}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-slate-500">Periodo y emisión</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {formatDate(config.fechaInicio)} – {formatDate(config.fechaFin)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Emitido: {formatDateTime(new Date())} ({authorRole})
                </p>
              </div>
            </div>

            {/* Aviso RF-10.7 Medido vs Estimado */}
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-semibold flex items-center gap-1.5">
                  <Info className="h-4 w-4 text-amber-700 shrink-0" />
                  Trazabilidad y alcance de datos (RF-10.7)
                </span>
                <div className="flex items-center gap-1.5">
                  <DocBadge variant="medido">Medido</DocBadge>
                  <DocBadge variant="estimado">Estimado por modelo</DocBadge>
                </div>
              </div>
              <p className="leading-relaxed text-[11px] text-amber-900">
                Los registros de precipitación histórica provienen de estaciones meteorológicas (
                <strong>Medido</strong>). Los parámetros topográficos del DEM, rutas de flujo,
                volúmenes de escurrimiento (SCS-CN) y zonas de susceptibilidad son resultados
                modelados (<strong>Estimado por modelo</strong>); su precisión depende de la
                resolución del DEM, la lluvia, el suelo y la cobertura vegetal.
              </p>
            </div>
          </section>

          {/* ─── BLOQUE 2: ÍNDICE ─────────────────────────────────────────────── */}
          <section data-pdf-block className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Índice de contenido
            </h2>
            <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
              {indiceItems.map((titulo, idx) => (
                <li key={idx} className="leading-relaxed">
                  {titulo}
                </li>
              ))}
            </ol>
          </section>

          {/* ─── SECCIÓN A: TOPOGRAFÍA Y PENDIENTES ───────────────────────────── */}
          {bloques.includes('topografia') && (
            <>
              <section data-pdf-block className="bg-white space-y-3">
                <SectionHeading
                  title="Análisis Topográfico y de Pendientes (DEM)"
                  badge="estimado"
                />

                {secciones.incluirEstadisticas && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <DocKpi label="Cota mínima" value={`${data.topografia.cotaMin_m} m.s.n.m.`} />
                    <DocKpi label="Cota máxima" value={`${data.topografia.cotaMax_m} m.s.n.m.`} />
                    <DocKpi
                      label="Pendiente media"
                      value={`${formatNumber(data.topografia.pendienteMedia_pct, 1)} %`}
                    />
                    <DocKpi
                      label="Resolución DEM"
                      value={`${data.topografia.resolucionDem_m} m`}
                    />
                  </div>
                )}

                {secciones.incluirMapas && (
                  <MapPlaceholder
                    title="Mapa de Elevaciones y Pendientes (DEM)"
                    subtitle={`${data.parcela.nombre} · Cotas ${data.topografia.cotaMin_m}–${data.topografia.cotaMax_m} m.s.n.m.`}
                    legendItems={[
                      { color: '#22c55e', label: '0–5% (Suave)' },
                      { color: '#eab308', label: '5–10% (Moderada)' },
                      { color: '#ef4444', label: '>10% (Fuerte)' },
                    ]}
                  />
                )}
              </section>

              {secciones.incluirGraficas && (
                <section data-pdf-block className="bg-white space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Distribución de superficie por clase de pendiente (ha)
                  </p>
                  <div className="h-52 w-full rounded border border-slate-200 p-2 bg-white">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.topografia.clasesPendiente}
                        margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="rango_pct" tick={{ fontSize: 10, fill: '#334155' }} />
                        <YAxis unit=" ha" tick={{ fontSize: 10, fill: '#334155' }} width={48} />
                        <Tooltip formatter={(v) => [`${formatNumber(Number(v ?? 0), 2)} ha`, 'Área']} />
                        <Bar dataKey="area_ha" name="Área (ha)" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              )}

              {secciones.incluirTablas && (
                <section data-pdf-block className="bg-white space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Tabla de clasificación de pendientes
                  </p>
                  <table className="w-full text-xs border border-slate-200 border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="border border-slate-200 px-2.5 py-2 text-left">Clase</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-left">Rango (%)</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-right">Área (ha)</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-right">%</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-left">Aptitud</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topografia.clasesPendiente.map((row) => (
                        <tr key={row.clase}>
                          <td className="border border-slate-200 px-2.5 py-1.5 font-medium">
                            {row.clase}
                          </td>
                          <td className="border border-slate-200 px-2.5 py-1.5">{row.rango_pct}</td>
                          <td className="border border-slate-200 px-2.5 py-1.5 text-right tabular-nums">
                            {formatNumber(row.area_ha, 2)}
                          </td>
                          <td className="border border-slate-200 px-2.5 py-1.5 text-right tabular-nums">
                            {formatNumber(row.porcentaje_pct, 1)} %
                          </td>
                          <td className="border border-slate-200 px-2.5 py-1.5 text-slate-600">
                            {row.clasificacion}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
            </>
          )}

          {/* ─── SECCIÓN B: PRECIPITACIÓN ─────────────────────────────────────── */}
          {bloques.includes('precipitacion') && (
            <>
              <section data-pdf-block className="bg-white space-y-3">
                <SectionHeading
                  title="Análisis de Precipitación del Periodo"
                  badge="medido"
                />

                {secciones.incluirEstadisticas && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <DocKpi
                      label="Precipitación total"
                      value={`${formatNumber(data.lluviaKpis.precipitacionTotal_mm, 1)} mm`}
                    />
                    <DocKpi
                      label="Nº de eventos"
                      value={String(data.lluviaKpis.totalEventos)}
                    />
                    <DocKpi
                      label="Intensidad máx."
                      value={`${formatNumber(data.lluviaKpis.intensidadMax_mmh, 1)} mm/h`}
                    />
                    <DocKpi
                      label="Duración promedio"
                      value={`${formatNumber(data.lluviaKpis.duracionPromedio_h, 2)} h`}
                    />
                  </div>
                )}
              </section>

              {secciones.incluirGraficas && data.lluviaSeries.length > 0 && (
                <section data-pdf-block className="bg-white space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Precipitación acumulada mensual en el periodo (mm)
                  </p>
                  <div className="h-56 w-full rounded border border-slate-200 p-2 bg-white">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.lluviaSeries}
                        margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="periodo" tick={{ fontSize: 10, fill: '#334155' }} />
                        <YAxis unit=" mm" tick={{ fontSize: 10, fill: '#334155' }} width={52} />
                        <Tooltip
                          formatter={(v) => [`${formatNumber(Number(v ?? 0), 1)} mm`, 'Precipitación']}
                        />
                        <Bar
                          dataKey="precipitacion_mm"
                          name="Precipitación (mm)"
                          fill="#2563eb"
                          radius={[3, 3, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              )}

              {secciones.incluirTablas && (
                <section data-pdf-block className="bg-white space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Eventos de lluvia representativos del periodo (últimos 8)
                  </p>
                  <table className="w-full text-xs border border-slate-200 border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="border border-slate-200 px-2.5 py-2 text-left">Estación</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-left">Inicio</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-right">Dur. (h)</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-right">Precip. (mm)</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-right">Int. (mm/h)</th>
                        <th className="border border-slate-200 px-2.5 py-2 text-left">Origen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.lluviaEventos.slice(0, 8).map((evt) => (
                        <tr key={evt.id}>
                          <td className="border border-slate-200 px-2.5 py-1.5 font-medium">
                            {evt.estacionNombre}
                          </td>
                          <td className="border border-slate-200 px-2.5 py-1.5 whitespace-nowrap">
                            {formatDateTime(evt.fechaInicio)}
                          </td>
                          <td className="border border-slate-200 px-2.5 py-1.5 text-right tabular-nums">
                            {formatNumber(evt.duracion_h, 1)}
                          </td>
                          <td className="border border-slate-200 px-2.5 py-1.5 text-right font-semibold tabular-nums">
                            {formatNumber(evt.precipitacion_mm, 1)}
                          </td>
                          <td className="border border-slate-200 px-2.5 py-1.5 text-right tabular-nums">
                            {formatNumber(evt.intensidadMax_mmh, 1)}
                          </td>
                          <td className="border border-slate-200 px-2.5 py-1.5">
                            <DocBadge variant={evt.fuente === 'measured' ? 'medido' : 'estimado'}>
                              {evt.fuente === 'measured' ? 'Medido' : 'Estimado'}
                            </DocBadge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
            </>
          )}

          {/* ─── SECCIÓN C: FLUJO Y VOLUMEN DE ESCURRIMIENTO ──────────────────── */}
          {bloques.includes('flujo_escurrimiento') && (
            <>
              <section data-pdf-block className="bg-white space-y-3">
                <SectionHeading
                  title="Dirección de Flujo y Volumen de Escurrimiento (SCS-CN)"
                  badge="estimado"
                />

                {secciones.incluirMapas && (
                  <MapPlaceholder
                    title="Mapa de Dirección de Flujo y Acumulación Superficial"
                    subtitle={`${data.parcela.nombre} · Cobertura: ${data.parcela.cobertura}`}
                    legendItems={[
                      { color: '#1d4ed8', label: 'Cauce principal' },
                      { color: '#38bdf8', label: 'Rutas secundarias' },
                      { color: '#f59e0b', label: 'Zonas de acumulación' },
                    ]}
                  />
                )}
              </section>

              {secciones.incluirGraficas && volumenChartData.length > 0 && (
                <section data-pdf-block className="bg-white space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Volumen escurrido vs. infiltrado por escenario (m³)
                  </p>
                  <div className="h-56 w-full rounded border border-slate-200 p-2 bg-white">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={volumenChartData}
                        margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="nombre" tick={{ fontSize: 10, fill: '#334155' }} />
                        <YAxis unit=" m³" tick={{ fontSize: 10, fill: '#334155' }} width={64} />
                        <Tooltip
                          formatter={(v, n) => [`${formatNumber(Number(v ?? 0), 1)} m³`, String(n ?? '')]}
                        />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar
                          dataKey="escurrido_m3"
                          name="Escurrido (m³)"
                          fill="#1d4ed8"
                          radius={[3, 3, 0, 0]}
                        />
                        <Bar
                          dataKey="infiltrado_m3"
                          name="Infiltrado (m³)"
                          fill="#0d9488"
                          radius={[3, 3, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              )}

              {secciones.incluirTablas && (
                <section data-pdf-block className="bg-white space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Tabla de resultados hidrológicos estimados por escenario
                  </p>
                  <table className="w-full text-[11px] border border-slate-200 border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="border border-slate-200 px-2 py-2 text-left">Escenario</th>
                        <th className="border border-slate-200 px-2 py-2 text-right">P (mm)</th>
                        <th className="border border-slate-200 px-2 py-2 text-right">Q (mm)</th>
                        <th className="border border-slate-200 px-2 py-2 text-right">Vol. esc. (m³)</th>
                        <th className="border border-slate-200 px-2 py-2 text-right">Vol. inf. (m³)</th>
                        <th className="border border-slate-200 px-2 py-2 text-right">Qp (m³/s)</th>
                        <th className="border border-slate-200 px-2 py-2 text-right">Acum. (ha)</th>
                        <th className="border border-slate-200 px-2 py-2 text-right">Rutas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.escenariosEvaluados.map((r) => (
                        <tr key={r.escenario.id}>
                          <td className="border border-slate-200 px-2 py-1.5 font-medium">
                            {r.escenario.nombre}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">
                            {formatNumber(r.escenario.precipitacion_mm, 1)}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-right font-semibold text-blue-800 tabular-nums">
                            {formatNumber(r.laminaEscurrida_mm, 2)}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">
                            {formatNumber(r.volumenEscurrido_m3, 1)}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">
                            {formatNumber(r.volumenInfiltrado_m3, 1)}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">
                            {formatNumber(r.caudalPico_m3s, 3)}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">
                            {formatNumber(r.areaAcumulacion_ha, 2)}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">
                            {r.rutasFlujo}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
            </>
          )}

          {/* ─── SECCIÓN D: SUSCEPTIBILIDAD INUNDACIÓN / EROSIÓN ──────────────── */}
          {bloques.includes('susceptibilidad') && (
            <>
              <section data-pdf-block className="bg-white space-y-3">
                <SectionHeading
                  title="Zonas Susceptibles a Inundación y Erosión"
                  badge="estimado"
                />

                {secciones.incluirMapas && (
                  <MapPlaceholder
                    title="Mapa de Susceptibilidad a Inundación y Erosión Hídrica"
                    subtitle={`${data.parcela.nombre} · Evaluación multi-criterio`}
                    legendItems={[
                      { color: '#dc2626', label: 'Riesgo Alto' },
                      { color: '#f59e0b', label: 'Riesgo Medio' },
                      { color: '#16a34a', label: 'Riesgo Bajo' },
                    ]}
                  />
                )}
              </section>

              {secciones.incluirTablas && (
                <section data-pdf-block className="bg-white space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Zonificación de riesgo y medidas de conservación recomendadas
                  </p>
                  <table className="w-full text-[11px] border border-slate-200 border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="border border-slate-200 px-2 py-2 text-left">Zona</th>
                        <th className="border border-slate-200 px-2 py-2 text-center">Inundación</th>
                        <th className="border border-slate-200 px-2 py-2 text-center">Erosión</th>
                        <th className="border border-slate-200 px-2 py-2 text-right">Área (ha)</th>
                        <th className="border border-slate-200 px-2 py-2 text-left">Recomendación</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.susceptibilidad.map((z) => (
                        <tr key={z.zona}>
                          <td className="border border-slate-200 px-2 py-1.5 font-medium">
                            {z.zona}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-center">
                            <RiskPill level={z.riesgoInundacion} />
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-center">
                            <RiskPill level={z.riesgoErosion} />
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">
                            {formatNumber(z.area_ha, 2)} ({formatNumber(z.porcentaje_pct, 0)}%)
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-slate-600">
                            {z.recomendacion}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
            </>
          )}

          {/* ─── OBSERVACIONES ────────────────────────────────────────────────── */}
          {config.observaciones?.trim() && (
            <section
              data-pdf-block
              className="bg-white rounded-lg border border-slate-200 p-4 space-y-1.5"
            >
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                Observaciones técnicas
              </h3>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                {config.observaciones}
              </p>
            </section>
          )}
        </div>
      </div>
    )
  },
)

// ─── Subcomponentes visuales del documento A4 (colores fijos para impresión) ──

function SectionHeading({
  title,
  badge,
}: {
  title: string
  badge: 'medido' | 'estimado'
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-300 pb-1.5">
      <h2 className="text-sm font-bold text-slate-900">{title}</h2>
      <DocBadge variant={badge}>
        {badge === 'medido' ? 'Medido' : 'Estimado por modelo'}
      </DocBadge>
    </div>
  )
}

function DocBadge({
  variant,
  children,
}: {
  variant: 'medido' | 'estimado'
  children: React.ReactNode
}) {
  return (
    <span
      className={
        variant === 'medido'
          ? 'inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-semibold'
          : 'inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-semibold'
      }
    >
      {children}
    </span>
  )
}

function DocKpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums">{value}</p>
    </div>
  )
}

function RiskPill({ level }: { level: 'Alto' | 'Medio' | 'Bajo' }) {
  const cls =
    level === 'Alto'
      ? 'bg-red-100 text-red-800'
      : level === 'Medio'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-emerald-100 text-emerald-800'
  return <span className={`px-1.5 py-0.5 rounded font-semibold text-[10px] ${cls}`}>{level}</span>
}

function MapPlaceholder({
  title,
  subtitle,
  legendItems,
}: {
  title: string
  subtitle: string
  legendItems: { color: string; label: string }[]
}) {
  return (
    <div className="rounded-lg border border-slate-300 bg-gradient-to-br from-blue-50 via-slate-50 to-emerald-50 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapIcon className="h-4 w-4 text-blue-700" />
          <div>
            <p className="text-xs font-semibold text-slate-900">{title}</p>
            <p className="text-[10px] text-slate-600">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-600">
          <Compass className="h-4 w-4 text-slate-700" />N
        </div>
      </div>

      {/* Grilla cartográfica simulada */}
      <div className="h-32 rounded border border-dashed border-blue-300 bg-white/70 flex flex-col items-center justify-center text-center px-4">
        <p className="text-xs font-medium text-blue-900">
          Vista cartográfica SIG · Proyección WGS84 / UTM 15N (Chiapas)
        </p>
        <p className="text-[10px] text-slate-500 mt-0.5">
          Capa raster/vector generada automáticamente al conectar servicio GIS backend
        </p>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-2 text-[10px] text-slate-700">
        <div className="flex items-center gap-3 flex-wrap">
          {legendItems.map((it) => (
            <span key={it.label} className="inline-flex items-center gap-1">
              <span
                className="h-2.5 w-2.5 rounded-sm inline-block"
                style={{ backgroundColor: it.color }}
              />
              {it.label}
            </span>
          ))}
        </div>
        <span className="font-mono text-slate-500">Escala gráfica: 0 — 100 — 250 m</span>
      </div>
    </div>
  )
}

import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import * as XLSX from 'xlsx'
import { formatDate, formatDateTime } from '@/shared/lib/utils'
import { getReportTypeMeta, slugifyFilename } from './reportCatalog'
import type { ConfigReporte, ReportPreviewData } from '../types'

/**
 * Genera y descarga un PDF en tamaño A4 a partir de los bloques `[data-pdf-block]`
 * de la vista previa HTML, paginando sin cortar tablas ni gráficas a la mitad.
 */
export async function exportReportToPdf(
  previewElement: HTMLElement,
  config: ConfigReporte,
): Promise<number> {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  })

  const pageWidth = pdf.internal.pageSize.getWidth()   // 210 mm
  const pageHeight = pdf.internal.pageSize.getHeight() // 297 mm
  const marginX = 12
  const marginTop = 12
  const marginBottom = 14
  const contentWidth = pageWidth - marginX * 2
  const maxPageContentHeight = pageHeight - marginTop - marginBottom

  const blockNodes = Array.from(
    previewElement.querySelectorAll<HTMLElement>('[data-pdf-block]'),
  )
  const targets = blockNodes.length > 0 ? blockNodes : [previewElement]

  let cursorY = marginTop

  for (let i = 0; i < targets.length; i++) {
    const el = targets[i]
    const canvas = await html2canvas(el, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
    })

    const imgData = canvas.toDataURL('image/png')
    let imgWidthMm = contentWidth
    let imgHeightMm = (canvas.height * imgWidthMm) / canvas.width

    // Si un bloque individual es más alto que el área útil, se escala para caber entero en una página
    if (imgHeightMm > maxPageContentHeight) {
      const ratio = maxPageContentHeight / imgHeightMm
      imgHeightMm = maxPageContentHeight
      imgWidthMm = imgWidthMm * ratio
    }

    // Salto de página limpio si el bloque no cabe en el espacio restante
    if (cursorY > marginTop && cursorY + imgHeightMm > pageHeight - marginBottom) {
      pdf.addPage()
      cursorY = marginTop
    }

    const offsetX = marginX + (contentWidth - imgWidthMm) / 2
    pdf.addImage(imgData, 'PNG', offsetX, cursorY, imgWidthMm, imgHeightMm, undefined, 'FAST')
    cursorY += imgHeightMm + 4
  }

  // Pie de página con numeración en todas las páginas
  const totalPages = pdf.getNumberOfPages()
  const meta = getReportTypeMeta(config.tipo)
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p)
    pdf.setFontSize(8)
    pdf.setTextColor(100, 116, 139)
    pdf.text(
      `HydroTerra · ${meta.nombre} (${meta.rf}) · Emitido ${formatDate(new Date())}`,
      marginX,
      pageHeight - 6,
    )
    pdf.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 6, {
      align: 'right',
    })
  }

  const filename = `${slugifyFilename(config.titulo || meta.nombre)}_${new Date()
    .toISOString()
    .split('T')[0]}.pdf`
  const blob = pdf.output('blob')
  pdf.save(filename)

  return Math.max(1, Math.round(blob.size / 1024))
}

/**
 * Genera y descarga un libro Excel (.xlsx) con una hoja por sección,
 * encabezados claros, unidades visibles y columna de origen (Medido vs Estimado por modelo).
 */
export function exportReportToExcel(
  config: ConfigReporte,
  data: ReportPreviewData,
): number {
  const wb = XLSX.utils.book_new()
  const meta = getReportTypeMeta(config.tipo)
  const bloques = meta.bloquesIncluidos

  // 1. Hoja de Resumen / Portada
  const resumenRows = [
    ['HydroTerra – Plataforma de Análisis de Escurrimiento Superficial', ''],
    ['Título del reporte', config.titulo],
    ['Tipo de reporte', `${meta.nombre} (${meta.rf})`],
    ['Fecha de emisión', formatDateTime(new Date())],
    ['Periodo analizado', `${formatDate(config.fechaInicio)} – ${formatDate(config.fechaFin)}`],
    ['Parcela', `${data.parcela.nombre} (${data.parcela.municipio})`],
    ['Área de parcela (ha)', data.parcela.area_ha],
    ['Curve Number (CN)', data.parcela.cn],
    ['Pendiente media (%)', data.parcela.pendiente_pct],
    ['Tipo de suelo', data.parcela.suelo],
    ['Cobertura vegetal', data.parcela.cobertura],
    ['Observaciones', config.observaciones?.trim() || 'Sin observaciones adicionales'],
    [
      'Aviso técnico (RF-10.7)',
      'Los datos de precipitación de estaciones corresponden a registros medidos; los resultados hidrológicos, de flujo y susceptibilidad son estimaciones por modelo cuya precisión depende del DEM, la lluvia, el suelo y la cobertura.',
    ],
  ]
  const wsResumen = XLSX.utils.aoa_to_sheet(resumenRows)
  wsResumen['!cols'] = [{ wch: 30 }, { wch: 75 }]
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen')

  // 2. Hoja de Topografía y Pendientes
  if (bloques.includes('topografia')) {
    const topoRows: (string | number)[][] = [
      ['Indicador topográfico (DEM)', 'Valor', 'Unidad', 'Origen'],
      ['Cota mínima', data.topografia.cotaMin_m, 'm.s.n.m.', 'Estimado por modelo'],
      ['Cota máxima', data.topografia.cotaMax_m, 'm.s.n.m.', 'Estimado por modelo'],
      ['Cota media', data.topografia.cotaMedia_m, 'm.s.n.m.', 'Estimado por modelo'],
      ['Desnivel total', data.topografia.desnivel_m, 'm', 'Estimado por modelo'],
      ['Pendiente media', data.topografia.pendienteMedia_pct, '%', 'Estimado por modelo'],
      ['Pendiente máxima', data.topografia.pendienteMax_pct, '%', 'Estimado por modelo'],
      ['Resolución DEM', data.topografia.resolucionDem_m, 'm', 'Estimado por modelo'],
      [],
      ['Clase de pendiente', 'Rango (%)', 'Área (ha)', 'Participación (%)', 'Clasificación', 'Origen'],
      ...data.topografia.clasesPendiente.map((c) => [
        c.clase,
        c.rango_pct,
        c.area_ha,
        c.porcentaje_pct,
        c.clasificacion,
        'Estimado por modelo',
      ]),
    ]
    const wsTopo = XLSX.utils.aoa_to_sheet(topoRows)
    wsTopo['!cols'] = [
      { wch: 28 },
      { wch: 16 },
      { wch: 14 },
      { wch: 18 },
      { wch: 28 },
      { wch: 22 },
    ]
    XLSX.utils.book_append_sheet(wb, wsTopo, 'Topografia_Pendientes')
  }

  // 3. Hoja de Precipitación
  if (bloques.includes('precipitacion')) {
    const precipRows: (string | number)[][] = [
      ['Resumen de precipitación del periodo', 'Valor', 'Unidad', 'Origen'],
      ['Precipitación acumulada', data.lluviaKpis.precipitacionTotal_mm, 'mm', 'Medido'],
      ['Número de eventos', data.lluviaKpis.totalEventos, 'eventos', 'Medido'],
      ['Intensidad máxima', data.lluviaKpis.intensidadMax_mmh, 'mm/h', 'Medido'],
      ['Duración promedio', data.lluviaKpis.duracionPromedio_h, 'h', 'Medido'],
      [],
      [
        'Estación',
        'Inicio',
        'Fin',
        'Duración (h)',
        'Precipitación (mm)',
        'Intensidad máx. (mm/h)',
        'Origen',
      ],
      ...data.lluviaEventos.slice(0, 100).map((e) => [
        e.estacionNombre,
        formatDateTime(e.fechaInicio),
        formatDateTime(e.fechaFin),
        e.duracion_h,
        e.precipitacion_mm,
        e.intensidadMax_mmh,
        e.fuente === 'medido' ? 'Medido' : 'Estimado por modelo',
      ]),
    ]
    const wsPrecip = XLSX.utils.aoa_to_sheet(precipRows)
    wsPrecip['!cols'] = [
      { wch: 30 },
      { wch: 18 },
      { wch: 18 },
      { wch: 14 },
      { wch: 18 },
      { wch: 22 },
      { wch: 22 },
    ]
    XLSX.utils.book_append_sheet(wb, wsPrecip, 'Precipitacion')
  }

  // 4. Hoja de Flujo y Escurrimiento
  if (bloques.includes('flujo_escurrimiento')) {
    const escRows: (string | number)[][] = [
      [
        'Escenario',
        'Método',
        'Precipitación P (mm)',
        'Duración (h)',
        'Intensidad (mm/h)',
        'Lámina escurrida Q (mm)',
        'Volumen escurrido (m³)',
        'Volumen infiltrado (m³)',
        'Caudal pico Qp (m³/s)',
        'Área acumulación (ha)',
        'Nº rutas de flujo',
        'Origen',
      ],
      ...data.escenariosEvaluados.map((r) => [
        r.escenario.nombre,
        r.escenario.metodo,
        r.escenario.precipitacion_mm,
        r.escenario.duracion_h,
        r.escenario.intensidad_mmh,
        r.laminaEscurrida_mm,
        r.volumenEscurrido_m3,
        r.volumenInfiltrado_m3,
        r.caudalPico_m3s,
        r.areaAcumulacion_ha,
        r.rutasFlujo,
        'Estimado por modelo',
      ]),
    ]
    const wsEsc = XLSX.utils.aoa_to_sheet(escRows)
    wsEsc['!cols'] = Array.from({ length: 12 }, () => ({ wch: 20 }))
    XLSX.utils.book_append_sheet(wb, wsEsc, 'Escurrimiento_Flujo')
  }

  // 5. Hoja de Susceptibilidad
  if (bloques.includes('susceptibilidad')) {
    const suscRows: (string | number)[][] = [
      [
        'Zona fisiográfica',
        'Riesgo inundación',
        'Riesgo erosión',
        'Área (ha)',
        'Participación (%)',
        'Recomendación técnica',
        'Origen',
      ],
      ...data.susceptibilidad.map((z) => [
        z.zona,
        z.riesgoInundacion,
        z.riesgoErosion,
        z.area_ha,
        z.porcentaje_pct,
        z.recomendacion,
        'Estimado por modelo',
      ]),
    ]
    const wsSusc = XLSX.utils.aoa_to_sheet(suscRows)
    wsSusc['!cols'] = [
      { wch: 22 },
      { wch: 18 },
      { wch: 16 },
      { wch: 12 },
      { wch: 16 },
      { wch: 48 },
      { wch: 22 },
    ]
    XLSX.utils.book_append_sheet(wb, wsSusc, 'Susceptibilidad')
  }

  const filename = `${slugifyFilename(config.titulo || meta.nombre)}_${new Date()
    .toISOString()
    .split('T')[0]}.xlsx`
  const outBuf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  const blob = new Blob([outBuf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)

  return Math.max(1, Math.round(blob.size / 1024))
}

/**
 * Genera y descarga un PDF A4 estructurado directamente a partir de los datos
 * (usado para re-descargar reportes recientes desde el panel lateral).
 */
export function exportSummaryPdfFromData(
  config: ConfigReporte,
  data: ReportPreviewData,
): number {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const meta = getReportTypeMeta(config.tipo)
  const marginX = 14
  let y = 18

  pdf.setFontSize(16)
  pdf.setTextColor(29, 78, 216)
  pdf.text('HydroTerra – Reporte Técnico', marginX, y)
  y += 8

  pdf.setFontSize(13)
  pdf.setTextColor(15, 23, 42)
  pdf.text(config.titulo, marginX, y, { maxWidth: 182 })
  y += 8

  pdf.setFontSize(9.5)
  pdf.setTextColor(71, 85, 105)
  pdf.text(`Tipo: ${meta.nombre} (${meta.rf})`, marginX, y)
  y += 5
  pdf.text(
    `Parcela: ${data.parcela.nombre} · ${data.parcela.municipio} (${data.parcela.area_ha} ha, CN ${data.parcela.cn})`,
    marginX,
    y,
  )
  y += 5
  pdf.text(
    `Periodo: ${formatDate(config.fechaInicio)} – ${formatDate(config.fechaFin)} · Emitido: ${formatDateTime(new Date())}`,
    marginX,
    y,
  )
  y += 8

  pdf.setDrawColor(203, 213, 225)
  pdf.line(marginX, y, 196, y)
  y += 7

  pdf.setFontSize(11)
  pdf.setTextColor(15, 23, 42)
  pdf.text('Resumen de indicadores hidrológicos y climáticos', marginX, y)
  y += 6

  pdf.setFontSize(9.5)
  pdf.setTextColor(51, 65, 85)
  pdf.text(
    `• Precipitación acumulada [Medido]: ${data.lluviaKpis.precipitacionTotal_mm} mm (${data.lluviaKpis.totalEventos} eventos, máx. ${data.lluviaKpis.intensidadMax_mmh} mm/h)`,
    marginX,
    y,
  )
  y += 5.5
  pdf.text(
    `• Topografía DEM [Estimado]: cotas ${data.topografia.cotaMin_m} – ${data.topografia.cotaMax_m} m.s.n.m., pendiente media ${data.topografia.pendienteMedia_pct}%`,
    marginX,
    y,
  )
  y += 8

  if (data.escenariosEvaluados.length > 0) {
    pdf.setFontSize(10.5)
    pdf.setTextColor(15, 23, 42)
    pdf.text('Escenarios de escurrimiento [Estimado por modelo]', marginX, y)
    y += 6
    pdf.setFontSize(9)
    pdf.setTextColor(51, 65, 85)
    data.escenariosEvaluados.forEach((r) => {
      pdf.text(
        `- ${r.escenario.nombre}: P=${r.escenario.precipitacion_mm} mm | Q=${r.laminaEscurrida_mm} mm | Vol. Esc.=${r.volumenEscurrido_m3} m³ | Qp=${r.caudalPico_m3s} m³/s`,
        marginX,
        y,
        { maxWidth: 182 },
      )
      y += 5.5
    })
  }

  y += 4
  pdf.setFontSize(8.5)
  pdf.setTextColor(146, 64, 14)
  pdf.text(
    'Aviso (RF-10.7): Los resultados hidrológicos son estimaciones por modelo; su precisión depende del DEM, la lluvia, el suelo y la cobertura.',
    marginX,
    y,
    { maxWidth: 182 },
  )

  const filename = `${slugifyFilename(config.titulo || meta.nombre)}_${new Date()
    .toISOString()
    .split('T')[0]}.pdf`
  const blob = pdf.output('blob')
  pdf.save(filename)
  return Math.max(1, Math.round(blob.size / 1024))
}

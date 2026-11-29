import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { parseGeographicFile } from '@/shared/utils/fileImport';

function createTextFile(content: string, name: string, type: string): File {
  const file = new File([content], name, { type });
  if (typeof file.text !== 'function') {
    Object.defineProperty(file, 'text', { value: async () => content });
  }
  return file;
}

describe('Importación real de archivos CSV, Excel y GeoJSON (RF-01.3)', () => {
  it('importa y valida un archivo CSV válido con coordenadas en Chiapas', async () => {
    const csv = [
      'latitud,longitud,elevacion',
      '16.2104,-93.2292,560',
      '16.2108,-93.2241,562',
      '16.2063,-93.2237,558',
      '16.2059,-93.2289,561',
    ].join('\n');

    const file = createTextFile(csv, 'lote_villaflores.csv', 'text/csv');
    const result = await parseGeographicFile(file);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.rows).toHaveLength(4);
    expect(result.areaHa).toBeGreaterThan(20);
    expect(result.averageElevationMsl).toBe(560);
    expect(result.geometry?.type).toBe('Polygon');
  });

  it('detecta errores por fila en un CSV con coordenadas inválidas', async () => {
    const invalidCsv = [
      'latitud,longitud,elevacion',
      '192.5,-93.2292,560',
      '16.2108,-93.2241,no_numerico',
      '16.2063,-93.2237,558',
    ].join('\n');

    const file = createTextFile(invalidCsv, 'invalido.csv', 'text/csv');
    const result = await parseGeographicFile(file);

    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Fila 2'))).toBe(true);
    expect(result.errors.some((e) => e.includes('Fila 3'))).toBe(true);
  });

  it('importa y valida un archivo GeoJSON Feature con geometría Polygon', async () => {
    const geojson = JSON.stringify({
      type: 'Feature',
      properties: { name: 'Lote GeoJSON Chiapas', elevationMsl: 810 },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-93.3489, 16.7294],
            [-93.3442, 16.7296],
            [-93.344, 16.7258],
            [-93.3487, 16.7256],
            [-93.3489, 16.7294],
          ],
        ],
      },
    });

    const file = createTextFile(geojson, 'parcela.geojson', 'application/geo+json');
    const result = await parseGeographicFile(file);

    expect(result.valid).toBe(true);
    expect(result.suggestedName).toBe('Lote GeoJSON Chiapas');
    expect(result.averageElevationMsl).toBe(810);
    expect(result.areaHa).toBeGreaterThan(15);
  });

  it('importa y valida una hoja de cálculo Excel (.xlsx) real', async () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([
      { lat: 15.0862, lng: -92.1885, elevacion: 1080 },
      { lat: 15.0866, lng: -92.1841, elevacion: 1090 },
      { lat: 15.0825, lng: -92.1838, elevacion: 1085 },
      { lat: 15.0821, lng: -92.1882, elevacion: 1082 },
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Coordenadas');
    const arrayBuf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    const file = new File([arrayBuf], 'cafetal_tapachula.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    if (typeof file.arrayBuffer !== 'function') {
      Object.defineProperty(file, 'arrayBuffer', { value: async () => arrayBuf });
    }

    const result = await parseGeographicFile(file);
    expect(result.valid).toBe(true);
    expect(result.format).toBe('xlsx');
    expect(result.areaHa).toBeGreaterThan(15);
  });

  it('rechaza formatos de archivo no soportados', async () => {
    const file = createTextFile('texto', 'notas.txt', 'text/plain');
    const result = await parseGeographicFile(file);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Formato no soportado');
  });
});

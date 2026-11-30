import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

async function loginAs(page: Page, roleButtonName: string) {
  await page.goto('/login');
  await page.getByRole('button', { name: roleButtonName }).click();
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

/**
 * Comprueba que el <canvas> WebGL de Three.js realmente renderiza píxeles variados
 * (malla 3D pintada) y no un lienzo vacío o monocromático.
 */
async function measureCanvasColorVariance(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const canvas = document.querySelector<HTMLCanvasElement>(sel);
    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      return { width: 0, height: 0, distinctColors: 0 };
    }
    const probe = document.createElement('canvas');
    probe.width = 64;
    probe.height = 64;
    const ctx = probe.getContext('2d');
    if (!ctx) return { width: canvas.width, height: canvas.height, distinctColors: 0 };
    ctx.drawImage(canvas, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;
    const buckets = new Set<string>();
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] >> 4;
      const g = data[i + 1] >> 4;
      const b = data[i + 2] >> 4;
      buckets.add(`${r},${g},${b}`);
    }
    return { width: canvas.width, height: canvas.height, distinctColors: buckets.size };
  }, selector);
}

test.describe('HydroTerra — Auditoría E2E RF-02 y RF-05 (Terreno 3D, Flujo, 5 Roles, WebGL, Responsive y axe-core)', () => {
  test('1. Visor 3D real WebGL, raycasting puntual, capas RF-05, cambio de parcela, sincronización 2D/3D, DEM modal y axe-core', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAs(page, 'Analista hidrológico');

    // Navegar a Terreno 3D
    const navStart = Date.now();
    await page.getByRole('link', { name: 'Terreno 3D' }).click();
    await expect(page).toHaveURL(/\/terrain-3d$/);
    await expect(page.getByTestId('terrain-3d-canvas-container')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('terrain-3d-canvas-container')).toHaveAttribute(
      'data-webgl-ready',
      'true',
      { timeout: 10000 },
    );
    const loadElapsedMs = Date.now() - navStart;
    expect(loadElapsedMs).toBeLessThan(12000);

    // Esperar render de los primeros cuadros 3D y validar píxeles reales de la malla (NO fallback)
    await page.waitForTimeout(900);
    await expect(page.getByTestId('terrain-webgl-fallback')).toHaveCount(0);
    const variance = await measureCanvasColorVariance(
      page,
      '[data-testid="terrain-3d-canvas-container"] canvas',
    );
    expect(variance.width).toBeGreaterThan(200);
    expect(variance.height).toBeGreaterThan(200);
    expect(variance.distinctColors).toBeGreaterThan(12);

    // Medir rendimiento básico de frames en el visor 3D
    const avgFrameMs = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const times: number[] = [];
          let last = performance.now();
          function tick(now: number) {
            times.push(now - last);
            last = now;
            if (times.length >= 12) {
              const avg = times.reduce((a, b) => a + b, 0) / times.length;
              resolve(avg);
            } else {
              requestAnimationFrame(tick);
            }
          }
          requestAnimationFrame(tick);
        }),
    );
    expect(avgFrameMs).toBeLessThan(200);

    // Inspección puntual por raycasting real al hacer clic en el centro de la malla 3D
    const canvasBox = await page
      .locator('[data-testid="terrain-3d-canvas-container"] canvas')
      .boundingBox();
    expect(canvasBox).not.toBeNull();
    if (canvasBox) {
      await page.mouse.click(
        canvasBox.x + canvasBox.width * 0.5,
        canvasBox.y + canvasBox.height * 0.52,
      );
    }
    await expect(page.getByTestId('terrain-point-inspector')).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('terrain-point-inspector')).toContainText('m s.n.m.');

    // Captura 1: Visor 3D — Elevaciones + curvas + rutas + inspección puntual
    await page.screenshot({ path: 'test-results/terrain-01-3d-elevations-1440.png' });

    // Accesibilidad axe-core en modo 3D (WCAG 2.1 A/AA)
    const axe3d = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axe3d.violations).toEqual([]);

    // Probar vistas predefinidas de cámara y exageración vertical
    await page.getByRole('button', { name: 'Cenital' }).click();
    await page.getByRole('button', { name: 'Perfil S' }).click();
    await page.getByRole('button', { name: 'Isométrica' }).click();
    await page.getByLabel('Factor de exageración vertical del relieve').fill('3');

    // Cambiar superficie a Pendientes (RF-05)
    await page.getByTestId('surface-mode-slope').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/terrain-02-3d-slopes-1440.png' });

    // Cambiar a Acumulación de flujo + activar vectores de dirección de flujo (D8) y ajustar opacidad
    await page.getByTestId('surface-mode-accumulation').click();
    await page.getByTestId('toggle-layer-flowVectors').check();
    await expect(page.getByTestId('opacity-layer-flowVectors')).toBeVisible();
    await page.getByTestId('opacity-layer-flowVectors').fill('0.75');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'test-results/terrain-03-3d-accumulation-routes-1440.png' });

    // Activar Zonas altas/bajas, abrir pestaña Análisis (estadísticas, pendientes, perfil, convergencia y depresiones)
    await page.getByTestId('toggle-layer-reliefZones').check();
    await page.getByTestId('surface-mode-elevation').click();
    await page.getByTestId('terrain-tab-analysis').click();
    await expect(page.getByText('Estadísticas del relieve')).toBeVisible();
    await expect(page.getByText('Perfil de elevación')).toBeVisible();
    await expect(page.getByText(/Zonas de convergencia/)).toBeVisible();
    await expect(page.getByText(/Depresiones y zonas notables/)).toBeVisible();
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'test-results/terrain-04-3d-convergence-depressions-1440.png' });

    const axeAnalysis = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axeAnalysis.violations).toEqual([]);

    // Cambiar a Mapa 2D sincronizado (MapLibre) conservando capas activas
    await page.getByTestId('view-mode-2d').click();
    await expect(page.getByTestId('terrain-2d-map-container')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('terrain-2d-map-container')).toHaveAttribute(
      'data-map-ready',
      'true',
      { timeout: 12000 },
    );
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test-results/terrain-05-2d-map-synced-1440.png' });

    // Cambiar de parcela reactivamente (parc-001 -> parc-002 Tapachula) y verificar actualización
    await page.locator('#header-active-parcel').selectOption('parc-002');
    await expect(page.getByText(/Tapachula, Chiapas/)).toBeVisible();
    await page.getByTestId('terrain-tab-metadata').click();
    await expect(page.getByTestId('terrain-side-panel-wrapper').getByText('parc-002')).toBeVisible();
    await expect(
      page.getByTestId('terrain-side-panel-wrapper').getByText('EPSG:4326'),
    ).toBeVisible();

    // Volver a Vista 3D en parcela 2 (ladera cafetalera de Tapachula) en modo Pendientes y validar modal DEM
    await page.getByTestId('view-mode-3d').click();
    await expect(page.getByTestId('terrain-3d-canvas-container')).toBeVisible({ timeout: 10000 });
    await page.getByTestId('terrain-tab-layers').click();
    await page.getByTestId('surface-mode-slope').click();
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'test-results/terrain-02-3d-slopes-tapachula-1440.png' });
    await page.getByTestId('open-dem-upload-btn').click();
    await expect(page.getByText('Carga y validación local de archivo DEM')).toBeVisible();
    await page.getByTestId('dem-file-upload-input').setInputFiles({
      name: 'finca_santa_maria_dem.tif',
      mimeType: 'image/tiff',
      buffer: Buffer.from('II*\x00demo-tiff-placeholder'),
    });
    await expect(page.getByTestId('dem-validation-result')).toBeVisible();
    await expect(page.getByText('Sin procesar en servidor')).toBeVisible();
    await expect(page.getByText(/No extraídos/i)).toBeVisible();

    const axeModal = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axeModal.violations).toEqual([]);
    await page.getByRole('button', { name: 'Entendido' }).click();

    const runtimeErrors = consoleErrors.filter(
      (e) =>
        !e.includes('Failed to load resource') &&
        !e.includes('net::ERR') &&
        !e.includes('tile.openstreetmap') &&
        !e.includes('arcgisonline'),
    );
    expect(runtimeErrors).toEqual([]);
  });

  test('2. Permisos RBAC de los 5 roles en /terrain-3d', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1) Administrador: acceso completo + Cargar DEM
    await loginAs(page, 'Administrador');
    await page.getByRole('link', { name: 'Terreno 3D' }).click();
    await expect(page).toHaveURL(/\/terrain-3d$/);
    await expect(page.getByTestId('open-dem-upload-btn')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();

    // 2) Analista hidrológico: acceso completo + Cargar DEM
    await loginAs(page, 'Analista hidrológico');
    await page.getByRole('link', { name: 'Terreno 3D' }).click();
    await expect(page.getByTestId('open-dem-upload-btn')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();

    // 3) Productor agrícola: solo lectura de sus 2 parcelas asignadas, sin Cargar DEM
    await loginAs(page, 'Productor agrícola');
    await page.getByRole('link', { name: 'Terreno 3D' }).click();
    await expect(page.getByTestId('terrain-3d-canvas-container')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('open-dem-upload-btn')).toHaveCount(0);
    const producerOptions = await page.locator('#header-active-parcel option').count();
    expect(producerOptions).toBe(2);
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();

    // 4) Usuario de consulta: solo lectura de 1 parcela autorizada, sin Cargar DEM
    await loginAs(page, 'Usuario de consulta');
    await page.getByRole('link', { name: 'Terreno 3D' }).click();
    await expect(page.getByTestId('terrain-3d-canvas-container')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('open-dem-upload-btn')).toHaveCount(0);
    const consultOptions = await page.locator('#header-active-parcel option').count();
    expect(consultOptions).toBe(1);
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();

    // 5) Técnico agrícola: sin acceso (sin enlace + redirección a /403)
    await loginAs(page, 'Técnico agrícola');
    await expect(page.getByRole('link', { name: 'Terreno 3D' })).toHaveCount(0);
    await page.evaluate(() => {
      window.history.pushState({}, '', '/terrain-3d');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/403/);
  });

  test('3. Responsive (1440, 1280, 768 y 375 px) y degradación controlada ante pérdida o ausencia de WebGL', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAs(page, 'Administrador');
    await page.getByRole('link', { name: 'Terreno 3D' }).click();
    await expect(page.getByTestId('terrain-3d-canvas-container')).toBeVisible({ timeout: 10000 });

    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(500);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Desbordamiento horizontal en /terrain-3d a ${vp.width}px`).toBe(false);

      if (vp.width === 768) {
        await page.screenshot({ path: 'test-results/terrain-06-tablet-768.png' });
      }
      if (vp.width === 375) {
        await page.screenshot({ path: 'test-results/terrain-07-mobile-375.png' });
        await page.getByTestId('toggle-terrain-panel-btn').click();
        await page.waitForTimeout(300);
        await page.screenshot({ path: 'test-results/terrain-08-mobile-375-panel.png' });
        await page.getByLabel('Cerrar panel de capas y análisis').click();
      }
    }

    // Prueba de pérdida de contexto WebGL (evento webglcontextlost real sobre el canvas)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>(
        '[data-testid="terrain-3d-canvas-container"] canvas',
      );
      if (canvas) {
        canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      }
    });
    await expect(page.getByTestId('terrain-webgl-fallback')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/Se perdió el contexto gráfico WebGL/i)).toBeVisible();

    // Recuperación haciendo clic en "Cambiar a Mapa 2D"
    await page.getByRole('button', { name: 'Cambiar a Mapa 2D' }).click();
    await expect(page.getByTestId('terrain-2d-map-container')).toBeVisible({ timeout: 10000 });
  });

  test('4. Auditoría de rendimiento real (FPS), fugas de memoria GPU/JS, 4 parcelas y todos los controles', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAs(page, 'Analista hidrológico');
    await page.getByRole('link', { name: 'Terreno 3D' }).click();
    await expect(page.getByTestId('terrain-3d-canvas-container')).toHaveAttribute(
      'data-webgl-ready',
      'true',
      { timeout: 12000 },
    );
    await page.waitForTimeout(700);

    // Helper para medir FPS y p50/p95 reales mediante requestAnimationFrame
    const measureFpsWindow = async (durationMs: number) =>
      page.evaluate(
        (ms) =>
          new Promise<{ fps: number; frames: number; avgFrameMs: number; p95FrameMs: number }>(
            (resolve) => {
              const deltas: number[] = [];
              const start = performance.now();
              let prev = start;
              function step(now: number) {
                deltas.push(now - prev);
                prev = now;
                if (now - start >= ms && deltas.length >= 8) {
                  const sorted = [...deltas].sort((a, b) => a - b);
                  const total = deltas.reduce((a, b) => a + b, 0);
                  const avg = total / deltas.length;
                  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
                  resolve({
                    fps: Number((1000 / Math.max(0.1, avg)).toFixed(1)),
                    frames: deltas.length,
                    avgFrameMs: Number(avg.toFixed(2)),
                    p95FrameMs: Number(p95.toFixed(2)),
                  });
                } else {
                  requestAnimationFrame(step);
                }
              }
              requestAnimationFrame(step);
            },
          ),
        durationMs,
      );

    const readTelemetry = async () =>
      page.evaluate(() => {
        const snap = window.__HYDROTERRA_GET_3D_TELEMETRY__?.() ?? null;
        const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
        return {
          ...snap,
          jsHeapMb: mem ? Number((mem.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
        };
      });

    const baselineTelemetry = await readTelemetry();
    expect(baselineTelemetry.geometries).toBeGreaterThan(0);

    // 1. Medir FPS en reposo
    const idlePerf = await measureFpsWindow(800);

    // 2. Medir FPS durante rotación/inclinación y zoom interactivos reales
    const canvasBox = await page
      .locator('[data-testid="terrain-3d-canvas-container"] canvas')
      .boundingBox();
    expect(canvasBox).not.toBeNull();

    const orbitPerfPromise = measureFpsWindow(1100);
    if (canvasBox) {
      const cx = canvasBox.x + canvasBox.width * 0.5;
      const cy = canvasBox.y + canvasBox.height * 0.5;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      for (let step = 1; step <= 10; step++) {
        await page.mouse.move(cx + step * 14, cy - step * 5);
        await page.waitForTimeout(35);
      }
      await page.mouse.up();
      await page.mouse.wheel(0, -180);
      await page.waitForTimeout(120);
      await page.mouse.wheel(0, 180);
    }
    const orbitPerf = await orbitPerfPromise;

    // 3. Verificar TODOS los botones de cámara, modos de superficie, capas, opacidades y leyenda
    for (const preset of ['Cenital', 'Perfil S', 'Perfil O', 'Isométrica']) {
      await page.getByRole('button', { name: preset }).click();
    }
    for (const aria of [
      'Acercar cámara',
      'Alejar cámara',
      'Rotar cámara a la izquierda',
      'Rotar cámara a la derecha',
      'Restablecer cámara',
    ]) {
      await page.getByRole('button', { name: aria }).click();
    }

    // Probar exageración vertical (in-place update) y opacidad de malla
    const zSlider = page.getByLabel('Factor de exageración vertical del relieve');
    await zSlider.fill('3.5');
    await zSlider.fill('2');
    await page.getByLabel('Opacidad de la superficie del terreno').fill('0.85');
    await page.getByLabel('Opacidad de la superficie del terreno').fill('1');

    // Probar los 4 modos temáticos y correspondencia exacta con la leyenda científica
    const modeLegendChecks: Array<{ id: string; expectedTitle: string }> = [
      { id: 'elevation', expectedTitle: 'Elevación DEM' },
      { id: 'slope', expectedTitle: 'Pendiente del terreno' },
      { id: 'accumulation', expectedTitle: 'Acumulación de flujo' },
      { id: 'aspect', expectedTitle: 'Orientación (aspecto)' },
    ];
    for (const chk of modeLegendChecks) {
      await page.getByTestId(`surface-mode-${chk.id}`).click();
      await expect(page.getByRole('region', { name: `Leyenda: ${chk.expectedTitle}` })).toBeVisible();
    }
    await page.getByTestId('surface-mode-elevation').click();

    // Probar todas las capas vectoriales y que la leyenda se sincronice
    const allLayerKeys = [
      'contours',
      'reliefZones',
      'depressions',
      'flowVectors',
      'runoffRoutes',
      'convergenceZones',
    ];
    for (const key of allLayerKeys) {
      const cb = page.getByTestId(`toggle-layer-${key}`);
      if (!(await cb.isChecked())) {
        await cb.check();
      }
      await expect(page.getByTestId(`opacity-layer-${key}`)).toBeVisible();
      await page.getByTestId(`opacity-layer-${key}`).fill('0.8');
    }
    await expect(page.getByText('Curvas de nivel').first()).toBeVisible();
    await expect(page.getByText('Zona alta', { exact: true })).toBeVisible();
    await expect(page.getByText('Zona baja', { exact: true }).first()).toBeVisible();

    // Probar contraer y expandir leyenda científica
    await page.getByRole('button', { name: 'Contraer leyenda científica' }).click();
    await expect(page.getByRole('button', { name: 'Leyenda científica' })).toBeVisible();
    await page.getByRole('button', { name: 'Leyenda científica' }).click();

    // Probar pestaña Análisis: selector de rutas de perfil + enfoque en convergencia y depresión
    await page.getByTestId('terrain-tab-analysis').click();
    await page.getByRole('button', { name: /Sec\. Oeste/i }).click();
    await page.getByRole('button', { name: 'Principal', exact: true }).click();
    await page.getByRole('button', { name: /Convergencia hídrica principal/i }).click();
    await page.getByTestId('terrain-tab-layers').click();

    // 4. Recorrer las 4 parcelas demostrativas + capturas de parc-003 (Mazatán) y parc-004 (Ocozocoautla)
    const parcelMetaChecks = [
      { id: 'parc-002', regionFragment: 'Tapachula' },
      { id: 'parc-003', regionFragment: 'Mazatán' },
      { id: 'parc-004', regionFragment: 'Ocozocoautla' },
      { id: 'parc-001', regionFragment: 'Villaflores' },
    ];
    for (const p of parcelMetaChecks) {
      await page.locator('#header-active-parcel').selectOption(p.id);
      await expect(page.getByText(new RegExp(p.regionFragment))).toBeVisible();
      await expect(page.getByText(/Modo demostración/i).first()).toBeVisible();
      await page.waitForTimeout(450);

      const v = await measureCanvasColorVariance(
        page,
        '[data-testid="terrain-3d-canvas-container"] canvas',
      );
      expect(v.distinctColors).toBeGreaterThan(10);

      if (p.id === 'parc-003') {
        await page.screenshot({ path: 'test-results/terrain-09-parc003-mazatan-3d.png' });
      }
      if (p.id === 'parc-004') {
        await page.getByTestId('surface-mode-aspect').click();
        await page.waitForTimeout(350);
        await page.screenshot({ path: 'test-results/terrain-10-parc004-ocozocoautla-aspect-3d.png' });
        await page.getByTestId('surface-mode-elevation').click();
      }
    }

    // 5. Prueba de fugas de memoria: 3 ciclos completos 3D -> 2D -> 3D
    for (let cycle = 0; cycle < 3; cycle++) {
      await page.getByTestId('view-mode-2d').click();
      await expect(page.getByTestId('terrain-2d-map-container')).toHaveAttribute(
        'data-map-ready',
        'true',
        { timeout: 12000 },
      );
      await page.getByTestId('view-mode-3d').click();
      await expect(page.getByTestId('terrain-3d-canvas-container')).toHaveAttribute(
        'data-webgl-ready',
        'true',
        { timeout: 12000 },
      );
      await page.waitForTimeout(300);
    }

    const afterTelemetry = await readTelemetry();
    // Verificar ausencia de crecimiento descontrolado en geometrías/texturas GPU
    expect(afterTelemetry.geometries ?? 0).toBeLessThanOrEqual(
      (baselineTelemetry.geometries ?? 0) + 6,
    );
    expect(afterTelemetry.textures ?? 0).toBeLessThanOrEqual(
      (baselineTelemetry.textures ?? 0) + 4,
    );

    const perfReport = {
      capturedAt: new Date().toISOString(),
      viewport: '1440x900',
      baselineTelemetry,
      afterStressTelemetry: afterTelemetry,
      idlePerf,
      orbitInteractionPerf: orbitPerf,
    };
    fs.mkdirSync(path.join(process.cwd(), 'test-results'), { recursive: true });
    fs.writeFileSync(
      path.join(process.cwd(), 'test-results', 'terrain-perf-report.json'),
      JSON.stringify(perfReport, null, 2),
      'utf-8',
    );
  });
});

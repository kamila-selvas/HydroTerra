import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('HydroTerra Frontend Dev 1 — E2E, MapLibre + Draw, RBAC, Responsive y axe-core', () => {
  test('flujo Técnico agrícola: login, RBAC 403, MapLibre 2D, Mapbox GL Draw y axe-core', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');

    // Auditoría axe-core en Login
    const loginAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(loginAxe.violations).toEqual([]);

    // Login como Técnico agrícola
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Verificar que Administración NO es visible para Técnico agrícola
    await expect(page.getByRole('link', { name: 'Usuarios y roles' })).toHaveCount(0);

    // Explorador 2D con MapLibre GL JS (abre inicialmente en pestaña Ficha)
    await page
      .getByRole('navigation', { name: 'Territorio y parcelas' })
      .getByRole('link', { name: 'Explorador 2D' })
      .click();
    await expect(page).toHaveURL(/\/parcels$/);
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('tab', { name: 'Ficha' })).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'test-results/01-maplibre-explorer-1440.png' });

    // Probar alternativa tabular accesible
    await page.getByRole('button', { name: 'Alternar vista tabular accesible' }).click();
    await expect(page.getByText('Listado tabular de parcelas')).toBeVisible();
    await page.getByRole('button', { name: 'Volver al mapa 2D' }).click();

    // Prueba REAL de compatibilidad MapLibre GL JS + Mapbox GL Draw en /parcels/new
    await page.getByRole('link', { name: 'Registrar parcela' }).click();
    await expect(page).toHaveURL(/\/parcels\/new/);
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('topology-status')).toContainText('Sin geometría');
    await expect(page.getByRole('button', { name: 'Registrar parcela' })).toBeDisabled();

    // Agregar 4 vértices reales por coordenadas con etiquetas visibles completas
    const coords = [
      ['16.2120', '-93.2210'],
      ['16.2122', '-93.2170'],
      ['16.2085', '-93.2168'],
      ['16.2083', '-93.2208'],
    ];
    for (const [lat, lng] of coords) {
      await page.getByLabel('Latitud (grados decimales)').fill(lat);
      await page.getByLabel('Longitud (grados decimales)').fill(lng);
      await page.getByRole('button', { name: /Añadir vértice/i }).click();
    }

    await expect(page.getByTestId('topology-status')).toContainText('Geometría preliminar válida');
    await page.getByLabel(/Nombre de la parcela/i).fill('Parcela Prueba E2E Chiapas');
    await page.getByLabel(/Elevación del terreno/i).fill('570');
    await expect(page.getByRole('button', { name: 'Registrar parcela' })).toBeEnabled();
    await page.screenshot({ path: 'test-results/02-maplibre-draw-digitize-1440.png' });

    await page.getByRole('button', { name: 'Registrar parcela' }).click();
    await expect(page).toHaveURL(/\/parcels$/);

    // Probar bloqueo RBAC SPA hacia /admin/users manteniendo sesión en memoria -> /403
    await page.evaluate(() => {
      window.history.pushState({}, '', '/admin/users');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/403/);
    await expect(page.getByText(/Permisos insuficientes/i)).toBeVisible();

    // Verificar 0 errores de runtime de MapLibre / Mapbox GL Draw
    const runtimeErrors = consoleErrors.filter(
      (e) => !e.includes('Failed to load resource') && !e.includes('net::ERR'),
    );
    expect(runtimeErrors).toEqual([]);
  });

  test('flujo Administrador, tablas administrativas, axe-core y responsive (1440, 1280, 768, 375)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/login');
    await page.getByRole('button', { name: 'Administrador' }).click();
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Auditoría axe-core en Dashboard
    const dashAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(dashAxe.violations).toEqual([]);
    await page.screenshot({ path: 'test-results/03-dashboard-admin-1280.png' });

    // Administración de usuarios
    await page.getByRole('link', { name: 'Usuarios y roles' }).click();
    await expect(page.getByText('Administración de usuarios y roles')).toBeVisible();
    const usersAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(usersAxe.violations).toEqual([]);

    // Auditoría de simulaciones (columnas separadas y sin borrado)
    await page.getByRole('link', { name: 'Auditoría de simulaciones' }).click();
    await expect(page.getByText('Volumen escurrido (m³)')).toBeVisible();
    await expect(page.getByText('Caudal pico (m³/s)')).toBeVisible();
    await expect(page.getByRole('button', { name: /Eliminar/i })).toHaveCount(0);
    const auditAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(auditAxe.violations).toEqual([]);
    await page.screenshot({ path: 'test-results/04-admin-audit-1280.png' });

    // Volver al Dashboard sin recargar para mantener sesión en memoria
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Verificación Responsive sin desbordamiento horizontal en 1440, 1280, 768 y 375
    const viewports = [
      { width: 1440, height: 900, file: 'test-results/05-responsive-1440.png' },
      { width: 1280, height: 800, file: 'test-results/06-responsive-1280.png' },
      { width: 768, height: 1024, file: 'test-results/07-responsive-768.png' },
      { width: 375, height: 812, file: 'test-results/08-responsive-375.png' },
    ];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Desbordamiento horizontal detectado en ${vp.width}px`).toBe(false);
      await page.screenshot({ path: vp.file });
    }

    // Probar menú hamburguesa en móvil 375px
    await page.getByRole('button', { name: /Abrir menú de navegación/i }).click();
    await expect(
      page
        .getByRole('navigation', { name: 'Territorio y parcelas' })
        .getByRole('link', { name: 'Explorador 2D' }),
    ).toBeVisible();
  });
});

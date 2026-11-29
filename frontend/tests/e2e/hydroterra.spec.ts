import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('HydroTerra — Auditoría Integral E2E, 5 Roles, MapLibre+Draw, Importación, Responsive y axe-core', () => {
  test('1. Técnico agrícola: 2D MapLibre, Suelos/Historial, Digitalización + Autointersección, Importación real CSV/GeoJSON, 403 y 404', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');

    const loginAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(loginAxe.violations).toEqual([]);

    // Login Técnico agrícola
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('link', { name: 'Usuarios y roles' })).toHaveCount(0);

    // Explorador 2D MapLibre (pestaña Ficha abierta por defecto en escritorio)
    await page
      .getByRole('navigation', { name: 'Territorio y parcelas' })
      .getByRole('link', { name: 'Explorador 2D' })
      .click();
    await expect(page).toHaveURL(/\/parcels$/);
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('tab', { name: 'Ficha' })).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(1400);
    await page.screenshot({ path: 'test-results/audit-01-explorer-1440.png' });

    // Editar Suelos y Cultivos + verificar campo condicional 'Otras coberturas' + verificar actualización en Historial
    await page.getByRole('tab', { name: 'Suelos y cultivos' }).click();
    await page.getByLabel('Otras coberturas').check();
    await expect(page.getByLabel('Especificar otras coberturas superficiales')).toBeVisible();
    await page.getByLabel('Especificar otras coberturas superficiales').fill('Rastrojo picado');
    await page.getByLabel('Tipo de cultivo establecido').fill('Maíz criollo de temporal');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();

    await page.getByRole('tab', { name: 'Historial' }).click();
    await expect(page.getByText('Actualización de suelos y cultivos').first()).toBeVisible();
    await expect(page.getByText('Maíz criollo de temporal').first()).toBeVisible();
    await page.screenshot({ path: 'test-results/audit-02-agronomy-history.png' });

    // Digitalización MapLibre + Mapbox GL Draw: vacío -> autointersección -> válido
    await page.getByRole('link', { name: 'Registrar parcela' }).click();
    await expect(page).toHaveURL(/\/parcels\/new/);
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('topology-status')).toContainText('Sin geometría');
    await expect(page.getByRole('button', { name: 'Registrar parcela' })).toBeDisabled();

    // Autointersección (moño)
    const bowtie: [string, string][] = [
      ['16.2104', '-93.2292'],
      ['16.2063', '-93.2237'],
      ['16.2108', '-93.2241'],
      ['16.2059', '-93.2289'],
    ];
    for (const [lat, lng] of bowtie) {
      await page.getByLabel('Latitud (grados decimales)').fill(lat);
      await page.getByLabel('Longitud (grados decimales)').fill(lng);
      await page.getByRole('button', { name: /Añadir vértice/i }).click();
    }
    await expect(page.getByTestId('topology-status')).toContainText('Autointersección detectada');
    await expect(page.getByRole('button', { name: 'Registrar parcela' })).toBeDisabled();

    // Limpiar y registrar polígono válido
    await page.getByRole('button', { name: 'Limpiar' }).click();
    const validPoly: [string, string][] = [
      ['16.2120', '-93.2210'],
      ['16.2122', '-93.2170'],
      ['16.2085', '-93.2168'],
      ['16.2083', '-93.2208'],
    ];
    for (const [lat, lng] of validPoly) {
      await page.getByLabel('Latitud (grados decimales)').fill(lat);
      await page.getByLabel('Longitud (grados decimales)').fill(lng);
      await page.getByRole('button', { name: /Añadir vértice/i }).click();
    }
    await expect(page.getByTestId('topology-status')).toContainText('Geometría preliminar válida');
    await page.getByLabel(/Nombre de la parcela/i).fill('Parcela Auditoría Chiapas');
    await page.getByLabel(/Elevación del terreno/i).fill('575');
    await page.getByRole('button', { name: 'Registrar parcela' }).click();
    await expect(page).toHaveURL(/\/parcels$/);

    // Importación REAL de archivos (CSV inválido + GeoJSON válido)
    await page.getByRole('link', { name: 'Importar archivos' }).click();
    await expect(page).toHaveURL(/\/parcels\/import/);

    const invalidCsv = Buffer.from(
      'latitud,longitud,elevacion\n192.45,-93.2292,560\n16.2108,-93.2241,abc\n16.2063,-93.2237,558',
      'utf-8',
    );
    await page.locator('#geo-file-input').setInputFiles({
      name: 'errores.csv',
      mimeType: 'text/csv',
      buffer: invalidCsv,
    });
    await expect(page.getByText(/Errores detectados en el archivo/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Confirmar importación/i })).toBeDisabled();

    const validGeoJson = Buffer.from(
      JSON.stringify({
        type: 'Feature',
        properties: { name: 'Lote Importado GeoJSON', elevationMsl: 612 },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [-93.2292, 16.2104],
              [-93.2241, 16.2108],
              [-93.2237, 16.2063],
              [-93.2289, 16.2059],
              [-93.2292, 16.2104],
            ],
          ],
        },
      }),
      'utf-8',
    );
    await page.locator('#geo-file-input').setInputFiles({
      name: 'lote_chiapas.geojson',
      mimeType: 'application/geo+json',
      buffer: validGeoJson,
    });
    await expect(page.getByRole('button', { name: /Confirmar importación/i })).toBeEnabled();
    const importAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(importAxe.violations).toEqual([]);
    await page.screenshot({ path: 'test-results/audit-03-import-valid.png' });

    // Verificar pantalla de edición (/parcels/parc-001/edit)
    await page.evaluate(() => {
      window.history.pushState({}, '', '/parcels/parc-001/edit');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByText('Editar parcela agrícola')).toBeVisible();
    await expect(page.getByTestId('topology-status')).toContainText('Geometría preliminar válida');
    await page.screenshot({ path: 'test-results/audit-04-edit-parcel.png' });

    // Verificar 403 en ruta administrativa y 404 en ruta inexistente
    await page.evaluate(() => {
      window.history.pushState({}, '', '/admin/users');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/403/);
    const axe403 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axe403.violations).toEqual([]);

    await page.evaluate(() => {
      window.history.pushState({}, '', '/ruta-que-no-existe');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByText('Página no encontrada')).toBeVisible();
    const axe404 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axe404.violations).toEqual([]);

    const runtimeErrors = consoleErrors.filter(
      (e) => !e.includes('Failed to load resource') && !e.includes('net::ERR'),
    );
    expect(runtimeErrors).toEqual([]);
  });

  test('2. Restricciones RBAC estrictas para Analista, Productor y Usuario de consulta', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // A) Analista hidrológico
    await page.goto('/login');
    await page.getByRole('button', { name: 'Analista hidrológico' }).click();
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('link', { name: 'Registrar parcela' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Simulaciones' })).toBeVisible();
    await page.getByRole('link', { name: 'Suelos y cultivos' }).click();
    await expect(page.getByLabel('Tipo de suelo')).toBeDisabled();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login/);

    // B) Productor agrícola (solo 2 parcelas asignadas, bloqueado de /parcels/new y /admin/*)
    await page.getByRole('button', { name: 'Productor agrícola' }).click();
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByText('Rancho San Rafael — Lote El Porvenir', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Plantación Los Mangos — Tablón 4')).toHaveCount(0);
    await page.evaluate(() => {
      window.history.pushState({}, '', '/parcels/new');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/403/);
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();

    // C) Usuario de consulta (solo 1 parcela autorizada, bloqueado de historial)
    await page.getByRole('button', { name: 'Usuario de consulta' }).click();
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByText('Rancho San Rafael — Lote El Porvenir', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Finca Santa María — Lote La Niebla')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Historial de cambios' })).toHaveCount(0);
    await page.evaluate(() => {
      window.history.pushState({}, '', '/parcels/history');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/403/);
  });

  test('3. Administrador (4 vistas admin), axe-core y Responsive completo (1440, 1280, 768 y 375 px + Mapa móvil)', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/login');
    await page.getByRole('button', { name: 'Administrador' }).click();
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    const dashAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(dashAxe.violations).toEqual([]);

    // 1. Usuarios y roles
    await page.getByRole('link', { name: 'Usuarios y roles' }).click();
    await expect(page.getByText('Administración de usuarios y roles')).toBeVisible();
    const usersAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(usersAxe.violations).toEqual([]);
    await page.screenshot({ path: 'test-results/audit-05-admin-users-1280.png' });

    // 2. Catastro global + modal Reasignar
    await page.getByRole('link', { name: 'Catastro global' }).click();
    await expect(page.getByText('Administración global de parcelas')).toBeVisible();
    await page.getByRole('button', { name: 'Reasignar' }).first().click();
    await expect(page.getByText('Reasignar productor de parcela')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    const parcelsAdminAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(parcelsAdminAxe.violations).toEqual([]);
    await page.screenshot({ path: 'test-results/audit-06-admin-parcels-1280.png' });

    // 3. Respaldos
    await page.getByRole('link', { name: 'Respaldos' }).click();
    await expect(page.getByText('Gestión y monitoreo de respaldos')).toBeVisible();
    const backupsAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(backupsAxe.violations).toEqual([]);
    await page.screenshot({ path: 'test-results/audit-07-admin-backups-1280.png' });

    // 4. Auditoría de simulaciones
    await page.getByRole('link', { name: 'Auditoría de simulaciones' }).click();
    await expect(page.getByText('Volumen escurrido (m³)')).toBeVisible();
    await expect(page.getByText('Caudal pico (m³/s)')).toBeVisible();
    await expect(page.getByRole('button', { name: /Eliminar/i })).toHaveCount(0);
    const auditAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(auditAxe.violations).toEqual([]);
    await page.screenshot({ path: 'test-results/audit-08-admin-audit-1280.png' });

    // Responsive 1440, 1280, 768 y 375 en Dashboard sin desbordamiento horizontal
    await page.getByRole('link', { name: 'Dashboard' }).click();
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Desbordamiento horizontal en Dashboard ${vp.width}px`).toBe(false);
      if (vp.width === 768) await page.screenshot({ path: 'test-results/audit-09-responsive-768.png' });
      if (vp.width === 375)
        await page.screenshot({ path: 'test-results/audit-10-responsive-375-dashboard.png' });
    }

    // Navegar al Mapa 2D en móvil 375px y verificar mapa usable (drawer cerrado por defecto, botón Abrir ficha visible)
    await page.getByRole('button', { name: /Abrir menú de navegación/i }).click();
    await page
      .getByRole('navigation', { name: 'Territorio y parcelas' })
      .getByRole('link', { name: 'Explorador 2D' })
      .click();
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /Abrir ficha/i })).toBeVisible();
    const mapOverflow375 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mapOverflow375).toBe(false);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'test-results/audit-11-responsive-375-map.png' });

    const runtimeErrors = consoleErrors.filter(
      (e) => !e.includes('Failed to load resource') && !e.includes('net::ERR'),
    );
    expect(runtimeErrors).toEqual([]);
  });
});

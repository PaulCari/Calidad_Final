import fs from 'node:fs';
import { expect, test } from '@playwright/test';

test.describe('TC-07, TC-08 y TC-09: Tablero GovQuality-PE, Reportes y Calidad Propia', () => {
  test('TC-07 carga KPIs, filtra cohorte Arequipa, ordena y muestra tendencia en modal', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('kpi-section')).toBeVisible();
    await expect(page.getByTestId('ranking-table')).toBeVisible();

    await page.getByTestId('cohort-filter').selectOption('arequipa');
    await expect(page.getByTestId('entity-row-gore-arequipa')).toBeVisible();
    await expect(page.getByTestId('entity-row-gore-cusco')).toHaveCount(0);

    await page.getByTestId('sort-toggle-btn').click();
    await expect(page.getByTestId('sort-toggle-btn')).toContainText('Menor a mayor');

    await page.getByTestId('detail-btn-gore-arequipa').click();
    const modal = page.getByTestId('entity-detail-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('5 Dimensiones ISO/IEC 25010:2023');
    await expect(page.getByTestId('history-trend-card')).toBeVisible();
    await page.getByTestId('close-modal-btn').click();
    await expect(modal).toHaveCount(0);
  });

  test('TC-08 abre informe técnico con fecha y violaciones WCAG ordenadas, y exporta CSV', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('detail-btn-mp-arequipa').click();

    const modal = page.getByTestId('entity-detail-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('Municipalidad Provincial de Arequipa');
    await expect(page.getByTestId('modal-executed-at')).toContainText('2026-12-15');
    await expect(modal).toContainText('AMBAR');

    const rows = page.locator('[data-testid="wcag-violations-table"] tbody tr');
    await expect(rows.nth(0)).toContainText('critical');
    await expect(rows.nth(1)).toContainText('serious');
    await expect(page.getByTestId('print-report-btn')).toBeVisible();

    await page.getByTestId('close-modal-btn').click();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-csv-btn').click(),
    ]);
    expect(download.suggestedFilename()).toBe('govquality-pe-resultados.csv');
    const csvPath = await download.path();
    const csvText = fs.readFileSync(csvPath!, 'utf-8');
    expect(csvText).toContain('indice_global,semaforo');
    expect(csvText).toContain('mp-arequipa');
  });

  test('TC-09 navega a Calidad del Sistema Propio y verifica trazabilidad, corridas y defectos', async ({ page }) => {
    await page.goto('/calidad-propia');
    await expect(page.getByTestId('traceability-table')).toBeVisible();
    await expect(page.getByTestId('traceability-table')).toContainText('R-01');
    await expect(page.getByTestId('traceability-table')).toContainText('R-10');
    await expect(page.getByTestId('traceability-table')).toContainText('Aceptado v1.1.0');
    await expect(page.getByTestId('e2e-runs-table')).toBeVisible();
    await expect(page.getByTestId('defects-table')).toContainText('DEF-01');
    await expect(page.getByTestId('defects-table')).toContainText('DEF-04');
  });
});

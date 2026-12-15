import { expect, test } from '@playwright/test';

test.describe('TC-07 y TC-08: Tablero GovQuality-PE y Calidad Propia', () => {
  test('TC-07 carga KPIs, filtra cohorte Arequipa y abre informe detallado', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('kpi-section')).toBeVisible();
    await expect(page.getByTestId('ranking-table')).toBeVisible();

    await page.getByTestId('cohort-filter').selectOption('arequipa');
    await expect(page.getByTestId('entity-row-gore-arequipa')).toBeVisible();
    await expect(page.getByTestId('entity-row-gore-cusco')).toHaveCount(0);

    await page.getByTestId('detail-btn-gore-arequipa').click();
    const modal = page.getByTestId('entity-detail-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('5 Dimensiones ISO/IEC 25010:2023');
    await expect(page.getByTestId('print-report-btn')).toBeVisible();
    await page.getByTestId('close-modal-btn').click();
    await expect(modal).toHaveCount(0);
  });

  test('TC-08 navega a Calidad del Sistema Propio y muestra trazabilidad', async ({ page }) => {
    await page.goto('/calidad-propia');
    await expect(page.getByTestId('traceability-table')).toBeVisible();
    await expect(page.getByTestId('traceability-table')).toContainText('R-01');
    await expect(page.getByTestId('traceability-table')).toContainText('R-10');
  });
});

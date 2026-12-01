import { test, expect, expectElementScreenshot } from './fixtures';
import { SEED_YEARBOOK } from './data';
import { openModal, rowAction, tableRows, waitForRows } from './table';

/**
 * Yearbook request details ("Validar información" > Anuario): one chart.js bar chart per
 * lapse 1 diagnostic area, drawn by app-graphic-bar through ng2-charts. They are the
 * reference for the ng2-charts/chart.js replacement. The bar colour is fixed, so no
 * seeded Math.random is needed.
 */
test.describe('yearbook request', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/pages/requests/requests-validate-information');
    await waitForRows(page);
    const row = tableRows(page).filter({ hasText: SEED_YEARBOOK.type });
    await expect(row).toHaveCount(1);
    await rowAction(row, 'view').click();
    await expect(openModal(page)).toBeVisible();
  });

  for (const area of SEED_YEARBOOK.areas) {
    test(`${area} lapse 1 chart`, async ({ page, apiServerErrors }) => {
      const block = openModal(page)
        .locator('.form-group')
        .filter({ has: page.locator('p.font-weight-bold', { hasText: new RegExp(`^\\s*${area}\\s*$`) }) })
        .filter({ has: page.locator('app-graphic-bar') })
        .first();
      const chart = block.locator('app-graphic-bar');
      await expect(chart.locator('canvas')).toBeVisible();
      await chart.scrollIntoViewIfNeeded();
      await expectElementScreenshot(page, chart, `yearbook-${area.toLowerCase()}-lapse1-chart.png`);
      expect(apiServerErrors).toEqual([]);
    });
  }
});

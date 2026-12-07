import { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { columnIndex, tableRows, waitForRows } from './table';

/**
 * Column filters of angular2-smart-table: typing in a filter narrows the rows and
 * clearing it brings every row back. Since angular2-smart-table 3 the filters no longer
 * ignore empty strings, so this pins the "cleared filter" path on a local table
 * (coordinators, LocalDataSource) and on a server table (information validation requests,
 * RequestsServerDataSource). Read-only: nothing is written.
 */

/** Data rows (those with action icons; an empty table shows a single message row). */
function dataRows(page: Page): Locator {
  return tableRows(page).filter({ has: page.locator('a.angular2-smart-action') });
}

/**
 * Filter one column by the text of its first cell, check the rows narrow, clear the
 * filter and check every row is back.
 *
 * :param page: Page that shows the table.
 * :param header: Header text of the filtered column (also the filter placeholder).
 */
async function filterAndClear(page: Page, header: string): Promise<void> {
  const initial = await waitForRows(page);
  expect(initial).toBeGreaterThan(1);
  const column = await columnIndex(page, header);
  expect(column).toBeGreaterThanOrEqual(0);
  const value = (await dataRows(page).first().locator('td').nth(column).innerText()).trim();
  expect(value).not.toBe('');

  // Type with real key presses: angular2-smart-table 3 filters on keyup/change, not on
  // the input event that fill() dispatches (2.x reacted to both).
  const filter = page.locator('angular2-smart-table thead').getByPlaceholder(header, { exact: true });
  await filter.pressSequentially(value);
  await expect.poll(() => dataRows(page).count()).toBeLessThan(initial);
  await expect(dataRows(page).first().locator('td').nth(column)).toContainText(value);

  await filter.press('ControlOrMeta+a');
  await filter.press('Backspace');
  await expect(filter).toHaveValue('');
  await expect.poll(() => dataRows(page).count()).toBe(initial);
}

test.describe('table filter', () => {
  test('table filter: clearing restores rows (local)', async ({ page }) => {
    await page.goto('/pages/coordinators-users');
    await filterAndClear(page, 'Nombre');
  });

  test('table filter: clearing restores rows (server)', async ({ page }) => {
    await page.goto('/pages/requests/requests-validate-information');
    await filterAndClear(page, 'N° de la solicitud');
  });
});
